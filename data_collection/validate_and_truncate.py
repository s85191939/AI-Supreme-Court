"""
Validate per-justice JSONL training files, count tokens with tiktoken
(gpt-4o-mini encoding), truncate any example >60k tokens, and write
truncated copies to data/training_truncated/per_justice/.
"""
import json
from pathlib import Path
import tiktoken

ROOT = Path(__file__).parent
SRC = ROOT / "data" / "training" / "per_justice"
DST = ROOT / "data" / "training_truncated" / "per_justice"
DST.mkdir(parents=True, exist_ok=True)

MAX_TOKENS = 60_000
# gpt-4o-mini uses the o200k_base encoding
ENC = tiktoken.get_encoding("o200k_base")

JUSTICES = [
    "roberts", "thomas", "alito", "sotomayor", "kagan",
    "gorsuch", "kavanaugh", "barrett", "jackson",
]

# Per OpenAI's chat-format token-counting guidance for o200k_base models.
TOKENS_PER_MESSAGE = 3
TOKENS_PER_REPLY = 3


def count_msg_tokens(messages):
    n = TOKENS_PER_REPLY
    for m in messages:
        n += TOKENS_PER_MESSAGE
        n += len(ENC.encode(m.get("role", "")))
        n += len(ENC.encode(m.get("content", "")))
    return n


def validate_example(obj, idx, path):
    errs = []
    if "messages" not in obj or not isinstance(obj["messages"], list):
        errs.append(f"{path}:{idx}: missing 'messages' list")
        return errs
    roles = [m.get("role") for m in obj["messages"]]
    if roles != ["system", "user", "assistant"]:
        errs.append(f"{path}:{idx}: roles={roles} (expected system,user,assistant)")
    for i, m in enumerate(obj["messages"]):
        if not isinstance(m.get("content"), str) or not m["content"].strip():
            errs.append(f"{path}:{idx}: message[{i}] empty/non-string content")
    return errs


def truncate_assistant(messages, max_tokens):
    """Truncate assistant content so total <= max_tokens; keep system/user intact."""
    sys_tokens = TOKENS_PER_MESSAGE + len(ENC.encode("system")) + len(ENC.encode(messages[0]["content"]))
    usr_tokens = TOKENS_PER_MESSAGE + len(ENC.encode("user")) + len(ENC.encode(messages[1]["content"]))
    overhead = TOKENS_PER_REPLY + sys_tokens + usr_tokens + TOKENS_PER_MESSAGE + len(ENC.encode("assistant"))
    budget = max_tokens - overhead
    if budget <= 0:
        return None  # system+user alone already exceed budget
    asst_ids = ENC.encode(messages[2]["content"])
    trimmed = ENC.decode(asst_ids[:budget])
    new_messages = [
        messages[0],
        messages[1],
        {"role": "assistant", "content": trimmed},
    ]
    return new_messages


def process_file(path: Path) -> dict:
    stats = {
        "file": path.name,
        "examples": 0,
        "errors": 0,
        "truncated": 0,
        "dropped": 0,
        "total_tokens_in": 0,
        "total_tokens_out": 0,
        "max_tokens_in": 0,
    }
    out_path = DST / path.name
    with path.open() as fin, out_path.open("w") as fout:
        for idx, line in enumerate(fin, 1):
            line = line.strip()
            if not line:
                continue
            stats["examples"] += 1
            obj = json.loads(line)
            errs = validate_example(obj, idx, path.name)
            if errs:
                stats["errors"] += len(errs)
                for e in errs:
                    print("  ERR", e)
                continue

            n = count_msg_tokens(obj["messages"])
            stats["total_tokens_in"] += n
            stats["max_tokens_in"] = max(stats["max_tokens_in"], n)

            if n > MAX_TOKENS:
                new_msgs = truncate_assistant(obj["messages"], MAX_TOKENS)
                if new_msgs is None:
                    stats["dropped"] += 1
                    continue
                obj = {"messages": new_msgs}
                stats["truncated"] += 1
                n_out = count_msg_tokens(new_msgs)
            else:
                n_out = n
            stats["total_tokens_out"] += n_out
            fout.write(json.dumps(obj) + "\n")
    return stats


def main():
    all_stats = []
    totals = {"examples": 0, "truncated": 0, "dropped": 0,
              "total_tokens_in": 0, "total_tokens_out": 0}
    print(f"{'file':<32} {'ex':>5} {'errs':>5} {'trunc':>6} {'drop':>5} "
          f"{'toks_in':>12} {'toks_out':>12} {'max':>8}")
    print("-" * 100)
    for justice in JUSTICES:
        for split in ("train", "eval"):
            path = SRC / f"{justice}_{split}.jsonl"
            if not path.exists():
                print(f"MISSING: {path}")
                continue
            s = process_file(path)
            all_stats.append(s)
            totals["examples"] += s["examples"]
            totals["truncated"] += s["truncated"]
            totals["dropped"] += s["dropped"]
            totals["total_tokens_in"] += s["total_tokens_in"]
            totals["total_tokens_out"] += s["total_tokens_out"]
            print(f"{s['file']:<32} {s['examples']:>5} {s['errors']:>5} "
                  f"{s['truncated']:>6} {s['dropped']:>5} "
                  f"{s['total_tokens_in']:>12,} {s['total_tokens_out']:>12,} "
                  f"{s['max_tokens_in']:>8,}")
    print("-" * 100)
    print(f"{'TOTAL':<32} {totals['examples']:>5} {'':>5} "
          f"{totals['truncated']:>6} {totals['dropped']:>5} "
          f"{totals['total_tokens_in']:>12,} {totals['total_tokens_out']:>12,}")

    # Cost estimate: gpt-4o-mini fine-tuning is $3.00 per 1M training tokens.
    # Only TRAIN files are billed, and by default 3 epochs (OpenAI auto may vary).
    print("\nCost estimate (post-truncation, train files only):")
    train_tokens_by_justice = {}
    for s in all_stats:
        name = s["file"].replace(".jsonl", "")
        justice, split = name.rsplit("_", 1)
        if split == "train":
            train_tokens_by_justice[justice] = s["total_tokens_out"]

    PRICE_PER_1M = 3.00
    EPOCHS = 3
    print(f"{'justice':<12} {'train_toks':>12} {'x3 epochs':>12} {'cost ($)':>10}")
    total_cost = 0.0
    total_billed = 0
    for justice, toks in train_tokens_by_justice.items():
        billed = toks * EPOCHS
        cost = billed / 1_000_000 * PRICE_PER_1M
        total_billed += billed
        total_cost += cost
        print(f"{justice:<12} {toks:>12,} {billed:>12,} {cost:>10.2f}")
    print(f"{'TOTAL':<12} {'':>12} {total_billed:>12,} {total_cost:>10.2f}")
    print(f"\n(Assumes {EPOCHS} epochs at ${PRICE_PER_1M}/1M tokens. "
          "OpenAI may select a different epoch count automatically.)")


if __name__ == "__main__":
    main()
