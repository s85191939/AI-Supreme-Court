"""
Second orchestrator: uses the NEW API key (proj_GRr9daYdyLMxPlMZSQ64ElJl)
to upload + fine-tune the 7 justices whose jobs failed on the old project
due to the $20 hard limit. State and log are separate from the first
orchestrator so both can run in parallel.

Run with:
    OPENAI_API_KEY=<new_key> python3 orchestrate_ft_new.py
"""
import json
import os
import time
from pathlib import Path
from openai import OpenAI, RateLimitError, BadRequestError

ROOT = Path(__file__).parent
DATA = ROOT / "data" / "training_truncated" / "per_justice"
STATE = ROOT / "ft_state_new.json"
LOG = ROOT / "orchestrate_new.log"
BASE_MODEL = "gpt-4o-mini-2024-07-18"
POLL_INTERVAL = 60

# Only the ones that failed on the old project
JUSTICES = [
    "thomas", "alito", "sotomayor", "kagan",
    "gorsuch", "kavanaugh", "jackson",
]

TERMINAL = {"succeeded", "failed", "cancelled"}

client = OpenAI()  # picks up OPENAI_API_KEY from env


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
        msg = e.response.json().get("error", {}).get("message", "") if e.response else str(e)
        log(f"[{justice}] rate-limited: {msg}")
        return False
    except BadRequestError as e:
        log(f"[{justice}] BAD REQUEST: {e}")
        entry["status"] = "failed"
        entry["error"] = str(e)
        save_state(state)
        return True
    entry["job_id"] = job.id
    entry["status"] = job.status
    entry["created_at"] = int(time.time())
    save_state(state)
    log(f"[{justice}] launched job_id={job.id} status={job.status}")
    return True


def refresh_status(justice: str, state: dict):
    entry = state[justice]
    job_id = entry.get("job_id")
    if not job_id or entry.get("status") in TERMINAL:
        return
    try:
        job = client.fine_tuning.jobs.retrieve(job_id)
    except Exception as e:
        log(f"[{justice}] status fetch failed: {e}")
        return
    if job.status != entry.get("status"):
        extra = ""
        if getattr(job, "trained_tokens", None):
            extra += f" trained_tokens={job.trained_tokens:,}"
        if getattr(job, "fine_tuned_model", None):
            extra += f" model={job.fine_tuned_model}"
        log(f"[{justice}] {entry.get('status')} -> {job.status}{extra}")
        entry["status"] = job.status
        if job.fine_tuned_model:
            entry["fine_tuned_model"] = job.fine_tuned_model
        if job.trained_tokens:
            entry["trained_tokens"] = job.trained_tokens
        if job.status == "failed" and getattr(job, "error", None):
            entry["error"] = str(job.error)
        save_state(state)


def summary(state: dict) -> str:
    return " ".join(f"{j}={state.get(j,{}).get('status','queued')}" for j in JUSTICES)


def main():
    # Sanity check
    key = os.environ.get("OPENAI_API_KEY", "")
    log(f"starting with API key ...{key[-4:]} (len={len(key)})")
    state = load_state()
    for j in JUSTICES:
        state.setdefault(j, {})
    save_state(state)

    # Upload files for any justice that hasn't been launched yet.
    for j in JUSTICES:
        if not state[j].get("job_id"):
            upload_if_needed(j, state)

    log("initial summary: " + summary(state))

    tick = 0
    while True:
        tick += 1
        for j in JUSTICES:
            if state[j].get("job_id") and state[j].get("status") not in TERMINAL:
                refresh_status(j, state)

        for j in JUSTICES:
            if not state[j].get("job_id") and state[j].get("train_file_id"):
                if not try_launch(j, state):
                    break  # hit the 5-concurrent cap; wait

        log(f"tick {tick}: " + summary(state))
        remaining = [j for j in JUSTICES if state[j].get("status") not in TERMINAL]
        if not remaining:
            log("ALL DONE (new project)")
            break
        time.sleep(POLL_INTERVAL)


if __name__ == "__main__":
    main()
