"""
Orchestrate all 9 fine-tune jobs. Polls active jobs every 60s and launches
queued justices as slots free up (OpenAI caps concurrent FT jobs per model
at 5). Writes progress to orchestrate.log and updates ft_state.json.
Exits once all 9 jobs reach a terminal state.
"""
import json
import time
from pathlib import Path
from openai import OpenAI, RateLimitError, BadRequestError

ROOT = Path(__file__).parent
DATA = ROOT / "data" / "training_truncated" / "per_justice"
STATE = ROOT / "ft_state.json"
LOG = ROOT / "orchestrate.log"
BASE_MODEL = "gpt-4o-mini-2024-07-18"
POLL_INTERVAL = 60

JUSTICES = [
    "roberts", "thomas", "alito", "sotomayor", "kagan",
    "gorsuch", "kavanaugh", "barrett", "jackson",
]

TERMINAL = {"succeeded", "failed", "cancelled"}
ACTIVE = {"validating_files", "queued", "running"}

client = OpenAI()


def log(msg: str):
    ts = time.strftime("%H:%M:%S")
    line = f"[{ts}] {msg}"
    print(line, flush=True)
    with LOG.open("a") as f:
        f.write(line + "\n")


def load_state() -> dict:
    if STATE.exists():
        return json.loads(STATE.read_text())
    return {}


def save_state(state: dict):
    STATE.write_text(json.dumps(state, indent=2))


def upload_if_needed(justice: str, state: dict):
    entry = state.setdefault(justice, {})
    if not entry.get("train_file_id"):
        p = DATA / f"{justice}_train.jsonl"
        log(f"[{justice}] uploading train ({p.stat().st_size:,} bytes)")
        with p.open("rb") as f:
            entry["train_file_id"] = client.files.create(file=f, purpose="fine-tune").id
        save_state(state)
    if not entry.get("eval_file_id"):
        p = DATA / f"{justice}_eval.jsonl"
        log(f"[{justice}] uploading eval ({p.stat().st_size:,} bytes)")
        with p.open("rb") as f:
            entry["eval_file_id"] = client.files.create(file=f, purpose="fine-tune").id
        save_state(state)


def try_launch(justice: str, state: dict) -> bool:
    """Attempt to create a fine-tune job. Returns True on success, False if
    rate-limited (slot unavailable)."""
    entry = state[justice]
    if entry.get("job_id"):
        return True
    try:
        job = client.fine_tuning.jobs.create(
            model=BASE_MODEL,
            training_file=entry["train_file_id"],
            validation_file=entry["eval_file_id"],
            suffix=justice,
        )
    except RateLimitError as e:
        log(f"[{justice}] rate-limited: {e.response.json().get('error', {}).get('message', '')}")
        return False
    except BadRequestError as e:
        log(f"[{justice}] BAD REQUEST: {e}")
        entry["status"] = "failed"
        entry["error"] = str(e)
        save_state(state)
        return True  # don't retry
    entry["job_id"] = job.id
    entry["status"] = job.status
    entry["created_at"] = int(time.time())
    save_state(state)
    log(f"[{justice}] launched job_id={job.id} status={job.status}")
    return True


def refresh_status(justice: str, state: dict):
    entry = state[justice]
    job_id = entry.get("job_id")
    if not job_id:
        return
    if entry.get("status") in TERMINAL:
        return
    try:
        job = client.fine_tuning.jobs.retrieve(job_id)
    except Exception as e:
        log(f"[{justice}] status fetch failed: {e}")
        return
    new_status = job.status
    if new_status != entry.get("status"):
        extra = ""
        if getattr(job, "trained_tokens", None):
            extra += f" trained_tokens={job.trained_tokens:,}"
        if getattr(job, "fine_tuned_model", None):
            extra += f" model={job.fine_tuned_model}"
        log(f"[{justice}] {entry.get('status')} -> {new_status}{extra}")
        entry["status"] = new_status
        if job.fine_tuned_model:
            entry["fine_tuned_model"] = job.fine_tuned_model
        if job.trained_tokens:
            entry["trained_tokens"] = job.trained_tokens
        if new_status == "failed":
            # capture error if present
            try:
                err = getattr(job, "error", None)
                if err:
                    entry["error"] = str(err)
            except Exception:
                pass
        save_state(state)


def summary(state: dict) -> str:
    parts = []
    for j in JUSTICES:
        s = state.get(j, {}).get("status", "queued")
        parts.append(f"{j}={s}")
    return " ".join(parts)


def main():
    state = load_state()
    # Ensure every justice has an entry; upload files for ones not yet launched.
    for j in JUSTICES:
        state.setdefault(j, {})
    save_state(state)

    # Pre-upload files for queued justices so that launching is fast when a slot opens.
    for j in JUSTICES:
        if not state[j].get("job_id"):
            upload_if_needed(j, state)

    log("initial summary: " + summary(state))

    tick = 0
    while True:
        tick += 1
        # Refresh all active job statuses
        for j in JUSTICES:
            if state[j].get("job_id") and state[j].get("status") not in TERMINAL:
                refresh_status(j, state)

        # Try launching any justice that has no job yet (slot-limited)
        launched_any = False
        for j in JUSTICES:
            if not state[j].get("job_id") and state[j].get("train_file_id"):
                ok = try_launch(j, state)
                if ok and state[j].get("job_id"):
                    launched_any = True
                if not ok:
                    break  # hit rate limit; wait for next tick

        # Check completion
        remaining = [j for j in JUSTICES if state[j].get("status") not in TERMINAL]
        if tick % 1 == 0:
            log(f"tick {tick}: " + summary(state))
        if not remaining:
            log("ALL DONE")
            break

        time.sleep(POLL_INTERVAL)


if __name__ == "__main__":
    main()
