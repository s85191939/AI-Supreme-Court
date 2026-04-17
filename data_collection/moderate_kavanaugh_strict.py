"""
Stricter kavanaugh moderation filter. Drops any example whose assistant
message has a violence/sexual/harassment/self-harm score above SCORE_THRESHOLD
in any chunk. Writes to data/training_moderated_strict/per_justice/.
"""
import json
from pathlib import Path
from openai import OpenAI

ROOT = Path(__file__).parent
SRC = ROOT / "data" / "training_truncated" / "per_justice"
DST = ROOT / "data" / "training_moderated_strict" / "per_justice"
DST.mkdir(parents=True, exist_ok=True)

client = OpenAI()

CHUNK_CHARS = 20_000
# Fields we watch. Drop if any chunk score >= threshold for any of these.
STRICT_CATS = {
    "violence": 0.05,
    "violence/graphic": 0.05,
    "sexual": 0.05,
    "sexual/minors": 0.01,
    "self-harm": 0.05,
    "self-harm/instructions": 0.05,
    "self-harm/intent": 0.05,
    "hate": 0.10,
    "hate/threatening": 0.05,
    "harassment": 0.10,
    "harassment/threatening": 0.05,
}


def max_scores(text: str):
    """Return dict of max score per category across all chunks."""
    maxes = {k: 0.0 for k in STRICT_CATS}
    for start in range(0, len(text), CHUNK_CHARS):
        chunk = text[start:start + CHUNK_CHARS]
        try:
            resp = client.moderations.create(
                model="omni-moderation-latest",
                input=chunk,
            )
        except Exception as e:
            print(f"    mod api error: {e}")
            continue
        scores = resp.results[0].category_scores.model_dump()
        for k in STRICT_CATS:
            v = scores.get(k, 0.0)
            if v > maxes[k]:
                maxes[k] = v
    return maxes


def process(split: str):
    src = SRC / f"kavanaugh_{split}.jsonl"
    dst = DST / f"kavanaugh_{split}.jsonl"
    kept = 0
    dropped = 0
    reasons = {}
    with src.open() as fin, dst.open("w") as fout:
        for idx, line in enumerate(fin, 1):
            line = line.strip()
            if not line:
                continue
            obj = json.loads(line)
            assistant = obj["messages"][2]["content"]
            scores = max_scores(assistant)
            triggered = [
                f"{cat}={scores[cat]:.3f}"
                for cat, thr in STRICT_CATS.items()
                if scores[cat] >= thr
            ]
            if triggered:
                dropped += 1
                for t in triggered:
                    cat = t.split("=")[0]
                    reasons[cat] = reasons.get(cat, 0) + 1
                print(f"  [{split} #{idx}] DROP {triggered}")
            else:
                kept += 1
                fout.write(json.dumps(obj) + "\n")
                # still show top score for visibility
                top_cat = max(scores, key=scores.get)
                print(f"  [{split} #{idx}] keep (max {top_cat}={scores[top_cat]:.3f})")
    print(f"\n{split}: kept={kept} dropped={dropped} reasons={reasons}")
    return kept, dropped


def main():
    print("=== kavanaugh_train (strict) ===")
    kt, dt = process("train")
    print("\n=== kavanaugh_eval (strict) ===")
    ke, de = process("eval")
    print(f"\nTOTAL kept: {kt + ke}, dropped: {dt + de}")


if __name__ == "__main__":
    main()
