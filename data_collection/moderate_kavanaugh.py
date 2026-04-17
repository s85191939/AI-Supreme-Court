"""
Run each kavanaugh training+eval example through the OpenAI moderation API,
drop any flagged example, and write clean versions to
data/training_moderated/per_justice/kavanaugh_{train,eval}.jsonl.
Prints which examples are flagged and by which category.
"""
import json
from pathlib import Path
from openai import OpenAI

ROOT = Path(__file__).parent
SRC = ROOT / "data" / "training_truncated" / "per_justice"
DST = ROOT / "data" / "training_moderated" / "per_justice"
DST.mkdir(parents=True, exist_ok=True)

client = OpenAI()

# Opinions can exceed the moderation API's token window. Chunk long texts.
# Use char-based chunking (moderation tokenizes differently); 20k chars ≈ 5k tokens.
CHUNK_CHARS = 20_000


def moderate_text(text: str):
    """Return (flagged, categories_set) across all chunks."""
    flagged = False
    cats = set()
    for start in range(0, len(text), CHUNK_CHARS):
        chunk = text[start:start + CHUNK_CHARS]
        try:
            resp = client.moderations.create(
                model="omni-moderation-latest",
                input=chunk,
            )
        except Exception as e:
            print(f"    moderation api error: {e}")
            continue
        r = resp.results[0]
        if r.flagged:
            flagged = True
            for cat, val in r.categories.model_dump().items():
                if val:
                    cats.add(cat)
    return flagged, cats


def process(split: str):
    src = SRC / f"kavanaugh_{split}.jsonl"
    dst = DST / f"kavanaugh_{split}.jsonl"
    kept = 0
    dropped = 0
    flags_by_cat = {}
    with src.open() as fin, dst.open("w") as fout:
        for idx, line in enumerate(fin, 1):
            line = line.strip()
            if not line:
                continue
            obj = json.loads(line)
            assistant = obj["messages"][2]["content"]
            print(f"  [{split} #{idx}] moderating ({len(assistant):,} chars)...", end=" ", flush=True)
            flagged, cats = moderate_text(assistant)
            if flagged:
                dropped += 1
                for c in cats:
                    flags_by_cat[c] = flags_by_cat.get(c, 0) + 1
                print(f"FLAGGED: {sorted(cats)}")
            else:
                kept += 1
                fout.write(json.dumps(obj) + "\n")
                print("ok")
    print(f"\n{split}: kept={kept} dropped={dropped}")
    if flags_by_cat:
        print("categories:", flags_by_cat)
    return kept, dropped


def main():
    print("=== kavanaugh_train ===")
    k_tr, d_tr = process("train")
    print("\n=== kavanaugh_eval ===")
    k_ev, d_ev = process("eval")
    print(f"\nTOTAL kept: {k_tr + k_ev}, dropped: {d_tr + d_ev}")


if __name__ == "__main__":
    main()
