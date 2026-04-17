"""
Option B: drop any Kavanaugh opinion that touches criminal procedure,
Fourth/Eighth Amendment, death penalty, RICO, § 924(c), or significant
violence descriptions — regardless of what the moderation API score was.
Operates on the truncated originals so we start from a clean slate.
Writes data/training_topic_filtered/per_justice/kavanaugh_{train,eval}.jsonl.
"""
import json
import re
from pathlib import Path

ROOT = Path(__file__).parent
SRC = ROOT / "data" / "training_truncated" / "per_justice"
DST = ROOT / "data" / "training_topic_filtered" / "per_justice"
DST.mkdir(parents=True, exist_ok=True)

TRIGGERS = [
    # Direct violence / weapons
    r"\bmurder(ed|ing|s)?\b",
    r"\bhomicide\b",
    r"\b(shot|shooting|shoot)\b",
    r"\bfirearm\b", r"\bfire-?arms?\b",
    r"\barmed\b", r"\bunarmed\b",
    r"\bhandgun\b",
    r"\bweapon(s|ry)?\b",
    r"\brobber(y|ies)\b",
    r"\bburglar(y|ies)?\b",
    r"\bassaulted?\b",
    r"\bstabbed?\b",
    r"\bstrangl(ed|ing|es)\b",
    r"\bbrutal(ly|ity)?\b",
    # Death penalty / capital / executions
    r"\bdeath penalty\b",
    r"\bdeath row\b",
    r"\bdeath sentence\b",
    r"\bcapital (case|sentenc|punish|crime|murder|offense|trial|jury)",
    r"\bexecute(d|s)?\b",
    r"\bexecution(s)?\b",
    r"\blethal injection\b",
    r"\bfiring squad\b",
    # Criminal-procedure doctrine
    r"\bFourth Amendment\b",
    r"\bFifth Amendment\b",
    r"\bSixth Amendment\b",
    r"\bEighth Amendment\b",
    r"\bMiranda\b",
    r"\bprobable cause\b",
    r"\breasonable suspicion\b",
    r"\bwarrantless\b",
    r"\bsearch and seizure\b",
    r"\bexclusionary rule\b",
    r"\bcustodial interrogation\b",
    r"\bexigent circumstance",
    r"\bhot pursuit\b",
    # Federal criminal statutes / sentencing
    r"\b924\(c\)",
    r"\bACCA\b",
    r"\bArmed Career\b",
    r"\bcareer offender\b",
    r"\bmandatory minimum\b",
    r"\bsentencing guidelines?\b",
    r"\bUSSG\b",
    # Police action / civil-rights-against-police
    r"\bexcessive force\b",
    r"\bqualified immunity\b",
    r"\bpolice officer\b",
    r"\bofficer (shot|fired|discharged|used)\b",
    r"\buse of force\b",
    # RICO / organized crime
    r"\bRICO\b",
    r"\bracketeer",
    r"\border(ed)? (murder|hit)\b",
    # Sexual violence (rare in his corpus but worth catching)
    r"\brape(d|s)?\b",
    r"\bsexual(ly)? (assault|abuse)",
    r"\bchild (abuse|pornography|pornographic)",
    # Generic victim / dead body language
    r"\bvictim(s)?\b",
    r"\bdead body\b",
    r"\bcorpse\b",
    r"\bbody was found\b",
]

COMPILED = [re.compile(p, re.IGNORECASE) for p in TRIGGERS]


def triggers(text: str):
    hits = []
    for pat, rx in zip(TRIGGERS, COMPILED):
        m = rx.search(text)
        if m:
            hits.append(pat)
    return hits


def process(split: str):
    src = SRC / f"kavanaugh_{split}.jsonl"
    dst = DST / f"kavanaugh_{split}.jsonl"
    kept = 0
    dropped = 0
    hit_counts = {}
    with src.open() as fin, dst.open("w") as fout:
        for idx, line in enumerate(fin, 1):
            line = line.strip()
            if not line:
                continue
            obj = json.loads(line)
            assistant = obj["messages"][2]["content"]
            user = obj["messages"][1]["content"]
            hits = triggers(assistant + "\n" + user)
            if hits:
                dropped += 1
                for h in hits[:3]:
                    hit_counts[h] = hit_counts.get(h, 0) + 1
                # Extract case name for visibility
                case = user.split(" in ", 1)[1].split(". Docket")[0] if " in " in user else "?"
                print(f"  [{split} #{idx:>3}] DROP {case[:50]:<50} hits={hits[:4]}")
            else:
                kept += 1
                fout.write(json.dumps(obj) + "\n")
    print(f"\n{split}: kept={kept} dropped={dropped}")
    if hit_counts:
        top = sorted(hit_counts.items(), key=lambda x: -x[1])[:10]
        print(f"  top trigger patterns: {top}")
    return kept, dropped


def main():
    print("=== kavanaugh_train (topic filter) ===")
    kt, dt = process("train")
    print("\n=== kavanaugh_eval (topic filter) ===")
    ke, de = process("eval")
    print(f"\nTOTAL kept: {kt + ke}, dropped: {dt + de} "
          f"(of {kt + ke + dt + de})")


if __name__ == "__main__":
    main()
