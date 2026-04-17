"""
Upload per-justice train/eval JSONL to OpenAI and launch fine-tune jobs
on gpt-4o-mini-2024-07-18, one per justice, suffix=justice. Writes state
to ft_state.json so poll_ft.py and test_ft.py can pick up the job IDs.
"""
import json
import os
import time
from pathlib import Path
from openai import OpenAI

ROOT = Path(__file__).parent
DATA = ROOT / "data" / "training_truncated" / "per_justice"
STATE = ROOT / "ft_state.json"
BASE_MODEL = "gpt-4o-mini-2024-07-18"

JUSTICES = [
    "roberts", "thomas", "alito", "sotomayor", "kagan",
    "gorsuch", "kavanaugh", "barrett", "jackson",
]

client = OpenAI()


def upload(path: Path) -> str:
    print(f"  uploading {path.name} ({path.stat().st_size:,} bytes)...", flush=True)
    with path.open("rb") as f:
        resp = client.files.create(file=f, purpose="fine-tune")
    print(f"    file_id={resp.id}", flush=True)
    return resp.id


def main():
    state = {}
    if STATE.exists():
        state = json.loads(STATE.read_text())
        print(f"Resuming from {STATE.name} with {len(state)} entries", flush=True)

    for justice in JUSTICES:
        entry = state.get(justice, {})
        if entry.get("job_id"):
            print(f"[{justice}] already launched: {entry['job_id']}", flush=True)
            continue

        train_path = DATA / f"{justice}_train.jsonl"
        eval_path = DATA / f"{justice}_eval.jsonl"
        assert train_path.exists() and eval_path.exists(), f"missing files for {justice}"

        print(f"\n[{justice}] ----------------------------------------", flush=True)
        if not entry.get("train_file_id"):
            entry["train_file_id"] = upload(train_path)
        if not entry.get("eval_file_id"):
            entry["eval_file_id"] = upload(eval_path)

        print(f"  creating fine-tune job (suffix={justice}) on {BASE_MODEL}", flush=True)
        job = client.fine_tuning.jobs.create(
            model=BASE_MODEL,
            training_file=entry["train_file_id"],
            validation_file=entry["eval_file_id"],
            suffix=justice,
        )
        entry["job_id"] = job.id
        entry["status"] = job.status
        entry["created_at"] = int(time.time())
        state[justice] = entry
        STATE.write_text(json.dumps(state, indent=2))
        print(f"    job_id={job.id} status={job.status}", flush=True)

    print(f"\nAll 9 jobs launched. State saved to {STATE}", flush=True)
    print("\nJob IDs:", flush=True)
    for j in JUSTICES:
        print(f"  {j:<12} {state[j]['job_id']}", flush=True)


if __name__ == "__main__":
    main()
