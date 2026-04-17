"""
Split combined CourtListener slip opinions into individual per-justice sections.

CourtListener v4 stores modern SCOTUS slip opinions as a single "010combined"
record per case — the text contains the syllabus, majority, concurrences, and
dissents glued together. This script parses those combined records and emits
separate JSONL output with one record per (case, justice, opinion_type).
"""

import argparse
import json
import re
from collections import defaultdict
from pathlib import Path

CURRENT_JUSTICES = {
    "ROBERTS": "roberts",
    "THOMAS": "thomas",
    "ALITO": "alito",
    "SOTOMAYOR": "sotomayor",
    "KAGAN": "kagan",
    "GORSUCH": "gorsuch",
    "KAVANAUGH": "kavanaugh",
    "BARRETT": "barrett",
    "JACKSON": "jackson",
}

ACTION_TO_TYPE = [
    (r"delivered the opinion of the Court", "majority"),
    (r"delivered the opinion of the court", "majority"),
    (r"announced the judgment of the Court", "plurality"),
    (r"concurring in the judgment in part and dissenting in part", "concurrence_in_part_and_dissent"),
    (r"concurring in part and dissenting in part", "concurrence_in_part_and_dissent"),
    (r"concurring in the judgment", "concurrence_in_judgment"),
    (r"concurring in part", "concurrence_in_part"),
    (r"concurring", "concurrence"),
    (r"dissenting", "dissent"),
]

_ACTION_ALT = "|".join(a.replace(" ", r"\s+") for a, _ in ACTION_TO_TYPE)

_JUSTICE_TOKEN = (
    r"(?:CHIEF\s+JUSTICE\s+ROBERTS"
    r"|Chief\s+Justice\s+Roberts"
    r"|JUSTICE\s+[A-Z][A-Z]+"
    r"|Justice\s+[A-Z][a-z]+)"
)
_JUSTICE_LIST = (
    rf"{_JUSTICE_TOKEN}"
    rf"(?:\s*,\s*{_JUSTICE_TOKEN})*"
    rf"(?:\s*,?\s*and\s+{_JUSTICE_TOKEN})?"
)

HEADER_RE = re.compile(
    rf"({_JUSTICE_LIST})"
    rf"(?:\s*,\s*with\s+whom[^.]{{1,400}}?,)?"
    rf"\s*,?\s*({_ACTION_ALT})\.",
    re.DOTALL,
)

JUSTICE_NAME_RE = re.compile(
    r"(?:CHIEF\s+JUSTICE\s+ROBERTS|Chief\s+Justice\s+Roberts"
    r"|JUSTICE\s+([A-Z][A-Z]+)|Justice\s+([A-Z][a-z]+))"
)


def classify_action(action_text: str) -> str:
    norm = re.sub(r"\s+", " ", action_text).lower()
    for pat, label in ACTION_TO_TYPE:
        if pat.lower() in norm:
            return label
    return "unknown"


def extract_justices(header_text: str) -> list[str]:
    """Return the list of justice short names named in a header block."""
    out = []
    for m in JUSTICE_NAME_RE.finditer(header_text):
        full = m.group(0)
        if full.startswith("CHIEF") or full.startswith("Chief"):
            out.append("roberts")
            continue
        last = (m.group(1) or m.group(2) or "").upper()
        if last in CURRENT_JUSTICES:
            out.append(CURRENT_JUSTICES[last])
    # dedupe while preserving order
    seen, uniq = set(), []
    for j in out:
        if j not in seen:
            seen.add(j)
            uniq.append(j)
    return uniq


def is_per_curiam(text: str) -> bool:
    return bool(re.search(r"\bPER\s+CURIAM\b", text[:5000]))


def find_headers(text: str) -> list[dict]:
    """Return header match info sorted by offset, filtered to current justices."""
    results = []
    seen_spans = set()
    for m in HEADER_RE.finditer(text):
        full = m.group(0)
        # Skip "J.," style running page headers — they don't contain the literal
        # word "JUSTICE" (they use "J.," instead)
        if ", J.," in full or ", JJ.," in full:
            continue
        justices = extract_justices(m.group(1))
        if not justices:
            continue
        action = classify_action(m.group(2))
        key = (m.start(), tuple(justices), action)
        if key in seen_spans:
            continue
        seen_spans.add(key)
        results.append({
            "start": m.start(),
            "end": m.end(),
            "header": re.sub(r"\s+", " ", full).strip(),
            "justices": justices,
            "opinion_type": action,
        })
    results.sort(key=lambda r: r["start"])
    return results


def strip_running_headers(text: str) -> str:
    """Remove slip-opinion running page headers and page numbers from body text."""
    # Running headers look like:  "THOMAS, J., concurring" or
    # "BREYER, SOTOMAYOR, and KAGAN, JJ., dissenting" on their own line(s),
    # often followed by a blank line. Also: "Cite as: 597 U. S. ___ (2022)"
    # and page numbers on their own line.
    patterns = [
        r"(?m)^\s*\d+\s+[A-Z][A-Z \.']+v\.[A-Z \.']+\s*$",
        r"(?m)^\s*[A-Z][A-Z, \.']+,\s+J\.\s*,\s*(?:concurring|dissenting)[^\n]*$",
        r"(?m)^\s*[A-Z][A-Z, \.']+,\s+JJ\.\s*,\s*(?:concurring|dissenting)[^\n]*$",
        r"(?m)^\s*Cite as:\s*\d+\s+U\.\s*S\._[^\n]*$",
        r"(?m)^\s*Opinion of [A-Z][A-Z ,\.']+\s*$",
        r"(?m)^\s*Opinion of the Court\s*$",
    ]
    for p in patterns:
        text = re.sub(p, "", text)
    text = re.sub(r"\n{3,}", "\n\n", text)
    return text.strip()


def split_combined(text: str, case_name: str) -> list[dict]:
    """Split one combined slip opinion into sections."""
    if is_per_curiam(text):
        return []
    headers = find_headers(text)
    if not headers:
        return []
    sections = []
    for i, h in enumerate(headers):
        body_start = h["end"]
        body_end = headers[i + 1]["start"] if i + 1 < len(headers) else len(text)
        body = text[body_start:body_end]
        body = strip_running_headers(body)
        if len(body.split()) < 50:
            continue
        for j in h["justices"]:
            sections.append({
                "justice": j,
                "opinion_type": h["opinion_type"],
                "header": h["header"],
                "text": body,
                "word_count": len(body.split()),
            })
    return sections


def load_combined_opinions(input_dir: Path) -> list[dict]:
    """Load all combined opinions across justice dirs, dedup by cluster_id."""
    seen = {}
    for justice_dir in sorted(p for p in input_dir.iterdir() if p.is_dir()):
        f = justice_dir / f"{justice_dir.name}_opinions.jsonl"
        if not f.exists():
            continue
        with open(f) as fh:
            for line in fh:
                if not line.strip():
                    continue
                r = json.loads(line)
                cid = r.get("cluster_id") or r.get("opinion_id")
                if cid not in seen:
                    seen[cid] = r
    return list(seen.values())


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--input", default="./data/opinions")
    parser.add_argument("--output", default="./data/opinions_split")
    parser.add_argument("--sample", type=str, default=None,
                        help="Print a summary for a case name substring instead of writing output")
    args = parser.parse_args()

    input_dir = Path(args.input)
    output_dir = Path(args.output)

    combined = load_combined_opinions(input_dir)
    print(f"Loaded {len(combined)} unique combined opinions")

    if args.sample:
        needle = args.sample.lower()
        for r in combined:
            if needle in r["case_name"].lower():
                print(f"\n=== {r['case_name']} ({r['date_filed']}) ===")
                print(f"    lead author: {r['justice']}  cluster={r['cluster_id']}  text={len(r['text'])} chars")
                secs = split_combined(r["text"], r["case_name"])
                if not secs:
                    print("    (no sections found — per curiam or unparseable)")
                    continue
                for s in secs:
                    print(f"    [{s['opinion_type']:<35}] {s['justice']:<10} "
                          f"{s['word_count']:>6} words  | header: {s['header'][:100]}")
        return

    output_dir.mkdir(parents=True, exist_ok=True)
    by_justice = defaultdict(list)
    type_counts = defaultdict(lambda: defaultdict(int))
    unparsed = 0
    per_curiam = 0

    for r in combined:
        if is_per_curiam(r["text"]):
            per_curiam += 1
            continue
        secs = split_combined(r["text"], r["case_name"])
        if not secs:
            unparsed += 1
            continue
        for s in secs:
            record = {
                "justice": s["justice"],
                "opinion_type": s["opinion_type"],
                "case_name": r["case_name"],
                "date_filed": r["date_filed"],
                "docket_number": r["docket_number"],
                "cluster_id": r["cluster_id"],
                "source_opinion_id": r["opinion_id"],
                "header": s["header"],
                "text": s["text"],
                "word_count": s["word_count"],
                "source_url": r.get("source_url", ""),
            }
            by_justice[s["justice"]].append(record)
            type_counts[s["justice"]][s["opinion_type"]] += 1

    for j, records in by_justice.items():
        jdir = output_dir / j
        jdir.mkdir(parents=True, exist_ok=True)
        with open(jdir / f"{j}_opinions.jsonl", "w") as fh:
            for rec in records:
                fh.write(json.dumps(rec) + "\n")

    print(f"\nResults:")
    print(f"  Combined opinions:  {len(combined)}")
    print(f"  Per curiam skipped: {per_curiam}")
    print(f"  Unparseable:        {unparsed}")
    print(f"\n  {'Justice':<12} {'Total':>6}  breakdown")
    for j in sorted(by_justice):
        parts = ", ".join(f"{t}={c}" for t, c in sorted(type_counts[j].items(), key=lambda x: -x[1]))
        print(f"  {j:<12} {len(by_justice[j]):>6}  {parts}")


if __name__ == "__main__":
    main()
