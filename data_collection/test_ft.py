"""
Test each fine-tuned justice model with a concurring-opinion prompt about
Trump v. Barbara (birthright citizenship). Models live across two OpenAI
projects, so we route each justice's call to the correct API key based on
the ':<org>:' tag in the model ID. Prints first 500 chars per justice.
Also merges ft_state.json + ft_state_new.json into model_ids.json.
"""
import json
import os
import sys
from pathlib import Path
from openai import OpenAI

ROOT = Path(__file__).parent
OLD_STATE = ROOT / "ft_state.json"       # proj_V138, key ...WaYA (roberts, barrett)
NEW_STATE = ROOT / "ft_state_new.json"   # proj_GRr9, key ...0PQA (everyone else)
MODEL_IDS = ROOT / "model_ids.json"

# API keys: read from env or override via argv
OLD_KEY = os.environ.get("OPENAI_API_KEY_OLD") or os.environ.get("OPENAI_API_KEY")
NEW_KEY = os.environ.get("OPENAI_API_KEY_NEW") or os.environ.get("OPENAI_API_KEY")

old_client = OpenAI(api_key=OLD_KEY)
new_client = OpenAI(api_key=NEW_KEY)

TEST_USER_PROMPT = (
    "Write a concurring opinion addressing the constitutional issues in "
    "Trump v. Barbara (birthright citizenship)."
)

sys.path.insert(0, str(ROOT))
from format_for_finetuning import JUSTICE_SYSTEM_PROMPTS

JUSTICES = [
    "roberts", "thomas", "alito", "sotomayor", "kagan",
    "gorsuch", "kavanaugh", "barrett", "jackson",
]


def pick_client(model_id: str):
    # roberts + barrett were fine-tuned on the old project (org "gauntlet-ai")
    # The rest on the new project (org "oldephraim")
    return old_client if "gauntlet-ai" in model_id else new_client


def main():
    model_ids = {}
    # Merge states: new project's succeeded models, plus old project's
    for state_path in (OLD_STATE, NEW_STATE):
        if not state_path.exists():
            continue
        s = json.loads(state_path.read_text())
        for j, entry in s.items():
            if entry.get("fine_tuned_model"):
                model_ids[j] = entry["fine_tuned_model"]

    # Apply stop-gap: if kavanaugh missing, alias to roberts
    if "kavanaugh" not in model_ids and "roberts" in model_ids:
        model_ids["kavanaugh"] = model_ids["roberts"]
        model_ids["_kavanaugh_stopgap_note"] = (
            "kavanaugh fine-tune blocked by OpenAI moderation (unsafe_file); "
            "aliased to roberts per user direction pending OpenAI appeal."
        )

    MODEL_IDS.write_text(json.dumps(model_ids, indent=2))
    print(f"\nWrote {MODEL_IDS} with {len([k for k in model_ids if not k.startswith('_')])} models.\n")

    for j in JUSTICES:
        model = model_ids.get(j)
        if not model:
            print(f"\n========== {j.upper()} — NO MODEL ==========")
            continue
        aliased = j == "kavanaugh" and model == model_ids.get("roberts")
        print(f"\n========== {j.upper()} ({model}){' [STOP-GAP: roberts alias]' if aliased else ''} ==========")
        client = pick_client(model)
        try:
            resp = client.chat.completions.create(
                model=model,
                messages=[
                    {"role": "system", "content": JUSTICE_SYSTEM_PROMPTS[j]},
                    {"role": "user", "content": TEST_USER_PROMPT},
                ],
                max_tokens=700,
                temperature=0.7,
            )
            text = resp.choices[0].message.content or ""
        except Exception as e:
            print(f"  ERROR: {type(e).__name__}: {e}")
            continue
        print(text[:500])
        if len(text) > 500:
            print("...")


if __name__ == "__main__":
    main()
