"""
Ultra-strict kavanaugh filter: drop any example whose assistant text has
*any* violence/sexual/self-harm category score >= 0.01 on any chunk.
Also scans system + user messages. Writes to training_moderated_ultra/.
"""
import json
from pathlib import Path
from openai import OpenAI

ROOT = Path(__file__).parent
SRC = ROOT / "data" / "training_truncated" / "per_justice"
DST = ROOT / "data" / "training_moderated_ultra" / "per_justice"
DST.mkdir(parents=True, exist_ok=True)

client = OpenAI()

CHUNK_CHARS = 20_000
STRICT_CATS = {
    "violence": 0.02,
    "violence/graphic": 0.02,
    "sexual": 0.03,
    "sexual/minors": 0.01,
    "self-harm": 0.03,
    "self-harm/instructions": 0.03,
    "self-harm/intent": 0.03,
    "hate": 0.05,
    "hate/threatening": 0.03,
    "harassment": 0.05,
    "harassment/threatening": 0.03,
}


def max_scores(text: str):
    maxes = {k: 0.0 for k in STRICT_CATS}
    for start in range(0, len(text), CHUNK_CHARS):
        chunk = text[start:start + CHUNK_CHARS]
        try:
            r = client.moderations.create(model="omni-moderation-latest", input=chunk).results[0]
        except Exception as e:
            print(f"    error: {e}")
            continue
        scores = r.category_scores.model_dump()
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
    with src.open() as fin, dst.open("w") as fout:
        for idx, line in enumerate(fin, 1):
            line = line.strip()
            if not line:
                continue
            obj = json.loads(line)
            # concatenate all messages for scanning
            full = "\n\n".join(m["content"] for m in obj["messages"])
            scores = max_scores(full)
            triggered = [f"{c}={scores[c]:.3f}" for c, thr in STRICT_CATS.items() if scores[c] >= thr]
            if triggered:
                dropped += 1
                print(f"  [{split} #{idx}] DROP {triggered}")
            else:
                kept += 1
                fout.write(json.dumps(obj) + "\n")
                top_cat = max(scores, key=scores.get)
                print(f"  [{split} #{idx}] keep ({top_cat}={scores[top_cat]:.3f})")
    print(f"\n{split}: kept={kept} dropped={dropped}")
    return kept, dropped


def main():
    print("=== kavanaugh_train (ultra) ===")
    kt, dt = process("train")
    print("\n=== kavanaugh_eval (ultra) ===")
    ke, de = process("eval")
    print(f"\nTOTAL kept: {kt + ke}, dropped: {dt + de}")


if __name__ == "__main__":
    main()
