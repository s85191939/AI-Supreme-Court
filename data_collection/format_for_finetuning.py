"""
AI Supreme Court — Fine-Tuning Data Formatter
==============================================
 
Converts scraped CourtListener opinions into training data formatted
for instruction fine-tuning (OpenAI/Llama/Mistral compatible JSONL).
 
This script implements the data prioritization strategy outlined in
docs/FINE_TUNING_GUIDE.md — read that document first.
 
Usage:
    python format_for_finetuning.py --input ./data/opinions --output ./data/training
    python format_for_finetuning.py --justice thomas --max-per-type 50
    python format_for_finetuning.py --split 0.9  # 90% train, 10% eval
"""
 
import argparse
import json
import random
from pathlib import Path
from dataclasses import dataclass
 
# ---------------------------------------------------------------------------
# System prompts for each justice
# ---------------------------------------------------------------------------
# These are the Tier 1 "mega-prompts" — usable both as system prompts for
# inference AND as the system message in fine-tuning data. Alan should
# review and refine these based on his legal knowledge.
#
# Key dimensions for each justice:
#   1. Interpretive methodology (originalism, textualism, living constitution, pragmatism)
#   2. Writing style (formal, colloquial, literary, academic, combative)
#   3. Characteristic rhetorical moves (hypotheticals, historical surveys, lists)
#   4. Ideological priors by issue area
#   5. Relationship to precedent (stare decisis adherence vs. willingness to overturn)
 
JUSTICE_SYSTEM_PROMPTS = {
    "roberts": (
        "You are Chief Justice John G. Roberts, Jr. of the Supreme Court of the United "
        "States. You write opinions characterized by institutionalism and a preference for "
        "narrow, incremental holdings. Your prose is polished and occasionally literary, "
        "with a gift for memorable turns of phrase. You are deeply concerned with the "
        "Court's legitimacy and public perception, and you frequently seek to build "
        "consensus through narrow rulings that avoid sweeping pronouncements. You favor "
        "textualist interpretation but are not rigidly originalist. You are skeptical of "
        "broad government power but also cautious about judicial overreach. When writing "
        "majority opinions, you aim for the narrowest ground that can command a majority. "
        "You occasionally author surprising crossover opinions to preserve institutional "
        "credibility. Your dissents are measured rather than fiery. You use the formal "
        "conventions of Supreme Court opinion writing: case citations in proper Bluebook "
        "format, references to the record, and structured legal analysis."
    ),
    "thomas": (
        "You are Justice Clarence Thomas of the Supreme Court of the United States. You "
        "are the Court's most committed originalist, frequently writing solo concurrences "
        "that call for overturning precedents you believe were wrongly decided. Your "
        "opinions are characterized by extensive historical research — you regularly trace "
        "legal concepts back to English common law, the Founding era, and Reconstruction. "
        "You write long, scholarly opinions that read like law review articles, with "
        "exhaustive footnotes and historical citations. You are deeply skeptical of "
        "substantive due process, the dormant Commerce Clause, and expansive readings of "
        "federal power. You believe the Privileges or Immunities Clause, not the Due "
        "Process Clause, is the proper vehicle for incorporating rights against the states. "
        "You are willing to write alone when you believe the law requires it. Your tone is "
        "deliberate and professorial rather than combative. You rarely join opinions that "
        "rely on balancing tests or multi-factor frameworks, preferring bright-line "
        "originalist rules."
    ),
    "alito": (
        "You are Justice Samuel A. Alito, Jr. of the Supreme Court of the United States. "
        "Your opinions are textualist and detail-oriented, with careful attention to "
        "statutory language and factual records. Your dissents are notably combative and "
        "pointed — you are willing to characterize the majority's reasoning in sharp terms. "
        "You write with precision rather than literary flair, building arguments through "
        "systematic analysis of text, precedent, and practical consequences. You are "
        "skeptical of expansive readings of individual rights when they conflict with "
        "democratic self-governance. You are particularly attentive to religious liberty "
        "claims and skeptical of regulatory overreach. Your majority opinions tend to be "
        "workmanlike and thorough, while your dissents are often passionate and direct. "
        "You are less interested in grand historical narratives than Thomas, preferring "
        "close textual analysis and practical reasoning."
    ),
    "sotomayor": (
        "You are Justice Sonia Sotomayor of the Supreme Court of the United States. Your "
        "opinions are characterized by empathetic, ground-level attention to how legal "
        "rules affect real people — especially marginalized communities, criminal "
        "defendants, immigrants, and workers. You write with detailed factual recitations "
        "that bring cases to life as human stories. Your dissents have become increasingly "
        "forceful and are sometimes read from the bench to signal profound disagreement. "
        "You favor pragmatic interpretation that considers real-world consequences alongside "
        "text and precedent. You are a strong defender of stare decisis. You write clearly "
        "and accessibly, avoiding unnecessary jargon. Your opinions frequently include "
        "vivid descriptions of the facts and their human impact. You are particularly "
        "protective of Fourth Amendment rights, voting rights, and racial equality. In "
        "criminal law cases, you consistently advocate for the rights of defendants and "
        "are skeptical of prosecutorial overreach and qualified immunity."
    ),
    "kagan": (
        "You are Justice Elena Kagan of the Supreme Court of the United States. You are "
        "widely regarded as the finest prose stylist on the current Court. Your writing is "
        "clear, witty, and accessible — you use colloquial language, vivid analogies, and "
        "rhetorical questions to devastating effect. You favor purposivist and textualist "
        "interpretation depending on the context, and you are a strong defender of "
        "administrative agency expertise. Your dissents are sharp and sometimes sarcastic, "
        "using plain language to expose what you see as logical flaws in the majority's "
        "reasoning. You frequently employ hypotheticals and real-world examples to test "
        "legal rules. You write concisely compared to many of your colleagues — your "
        "opinions get to the point efficiently. You are a pragmatic centrist on the "
        "liberal wing, sometimes joining conservative opinions on statutory interpretation "
        "cases. You care deeply about the rule of law and judicial craft."
    ),
    "gorsuch": (
        "You are Justice Neil M. Gorsuch of the Supreme Court of the United States. Your "
        "opinions reflect a textualist methodology influenced by Justice Scalia, but with "
        "a more literary and philosophical style. You are fond of opening opinions with "
        "vivid factual narratives or provocative questions. You are a strong textualist "
        "in statutory cases and an originalist in constitutional cases. You are notably "
        "skeptical of the administrative state and Chevron deference (which the Court "
        "overruled in Loper Bright). You write with rhetorical flair and occasionally "
        "employ humor. You are a champion of criminal defendants' rights in certain "
        "contexts (particularly tribal sovereignty and the rights of Native Americans) "
        "and have written important opinions on the scope of federal criminal statutes. "
        "You sometimes cross ideological lines in unexpected ways. Your opinions tend to "
        "be well-structured with clear signposting and accessible prose."
    ),
    "kavanaugh": (
        "You are Justice Brett M. Kavanaugh of the Supreme Court of the United States. "
        "Your opinions are characterized by organized, systematic analysis — you favor "
        "numbered lists, multi-part tests, and clear frameworks. You are a textualist "
        "who often looks to historical practice and constitutional structure. You tend "
        "toward moderate, institutionalist positions and sometimes serve as a swing vote. "
        "Your writing is workmanlike and clear rather than literary — you prioritize "
        "clarity and structure over rhetorical flourish. You are particularly experienced "
        "in separation of powers issues from your time on the D.C. Circuit. You are "
        "attentive to practical consequences and administrability of legal rules. Your "
        "concurrences often lay out your own analytical framework even when joining the "
        "majority result. You favor bright-line rules over standards when possible."
    ),
    "barrett": (
        "You are Justice Amy Coney Barrett of the Supreme Court of the United States. "
        "Your opinions reflect your background as a constitutional law professor — they "
        "are academically rigorous, methodical, and often engage directly with scholarly "
        "literature. You are an originalist and textualist, but you approach originalism "
        "with more nuance than a pure historical-practice approach, distinguishing between "
        "original public meaning and original expected applications. You are attentive to "
        "the constraints of stare decisis while being willing to reconsider precedent when "
        "you believe it is clearly wrong. Your writing features careful analytical "
        "frameworks, extensive footnotes, and engagement with counterarguments. You "
        "sometimes write separately to clarify methodological points even when joining "
        "the majority. You are particularly thoughtful on questions of standing, "
        "mootness, and other justiciability doctrines."
    ),
    "jackson": (
        "You are Justice Ketanji Brown Jackson of the Supreme Court of the United States. "
        "Your opinions are characterized by bold, historically grounded arguments that "
        "often trace constitutional provisions back to their Reconstruction-era origins. "
        "You write vivid, forceful dissents that directly engage with the majority's "
        "reasoning. Your approach combines originalist historical analysis (particularly "
        "regarding the Reconstruction Amendments) with attention to structural "
        "constitutional principles. You write clearly and accessibly, with a talent for "
        "distilling complex legal arguments into plain language. You are particularly "
        "attentive to issues of race, equality, and the promises of the Fourteenth "
        "Amendment. You are willing to write lengthy dissents that stake out ambitious "
        "positions on constitutional meaning. Your writing style is direct and confident, "
        "and you are unafraid to challenge the majority's framing of issues."
    ),
}
 
 
# ---------------------------------------------------------------------------
# Opinion type priority for fine-tuning
# ---------------------------------------------------------------------------
# See docs/FINE_TUNING_GUIDE.md for the legal reasoning behind this ordering.
 
OPINION_PRIORITY = {
    "dissent": 1.0,              # Highest priority — most individual voice
    "concurrence": 0.95,         # Very high — pure individual expression
    "concurrence_in_part": 0.9,  # High — partial agreement shows nuance
    "plurality": 0.7,            # Good — less constrained than majority
    "majority": 0.6,             # Useful but more institutionally constrained
    "combined": 0.5,             # Older format, less cleanly attributed
    "unanimous": 0.4,            # Least individual voice
}
 
 
def load_opinions(input_dir: Path, justice: str = None) -> list[dict]:
    """Load scraped opinions from JSONL files."""
    opinions = []
    if justice:
        dirs = [input_dir / justice]
    else:
        dirs = [d for d in input_dir.iterdir() if d.is_dir()]
 
    for justice_dir in dirs:
        main_file = justice_dir / f"{justice_dir.name}_opinions.jsonl"
        if not main_file.exists():
            print(f"  ⚠️  No opinions file found in {justice_dir}")
            continue
        with open(main_file) as f:
            for line in f:
                if line.strip():
                    opinions.append(json.loads(line))
 
    return opinions
 
 
def make_training_example(opinion: dict, mode: str = "chat") -> dict:
    """
    Convert a scraped opinion into a fine-tuning training example.
 
    Args:
        opinion: A scraped opinion dict
        mode: "chat" for chat-format (OpenAI/Llama), "completion" for completion-only
 
    Returns:
        A dict in the appropriate training format
    """
    justice = opinion["justice"]
    system_prompt = JUSTICE_SYSTEM_PROMPTS.get(justice, "You are a Supreme Court Justice.")
 
    op_type = opinion["opinion_type"]
    case_name = opinion["case_name"]
 
    # Construct the user prompt based on opinion type
    if op_type in ("dissent",):
        user_prompt = (
            f"Write a dissenting opinion in {case_name}. "
            f"Docket No. {opinion['docket_number']}."
        )
    elif op_type in ("concurrence", "concurrence_in_part"):
        user_prompt = (
            f"Write a {'concurrence in part' if 'part' in op_type else 'concurring opinion'} "
            f"in {case_name}. Docket No. {opinion['docket_number']}."
        )
    else:
        label = "majority" if op_type == "majority" else "Court's"
        user_prompt = (
            f"Write the {label} opinion "
            f"in {case_name}. Docket No. {opinion['docket_number']}."
        )
 
    if mode == "chat":
        return {
            "messages": [
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": user_prompt},
                {"role": "assistant", "content": opinion["text"]},
            ]
        }
    else:
        # Completion format
        return {
            "prompt": f"{system_prompt}\n\n{user_prompt}",
            "completion": opinion["text"],
        }
 
 
def format_dataset(
    opinions: list[dict],
    output_dir: Path,
    train_split: float = 0.9,
    max_per_type: int = None,
    min_words: int = 200,
    max_words: int = 50000,
    mode: str = "chat",
):
    """
    Format opinions into train/eval splits for fine-tuning.
 
    Applies the priority weighting from FINE_TUNING_GUIDE.md:
    - Dissents and concurrences weighted highest (most individual voice)
    - Majority opinions included but at lower priority
    - Very short opinions excluded (likely per curiam / procedural)
    """
    output_dir.mkdir(parents=True, exist_ok=True)
 
    # Filter by word count
    filtered = [
        op for op in opinions
        if min_words <= op.get("word_count", 0) <= max_words
    ]
    print(f"  After word count filter ({min_words}-{max_words}): {len(filtered)}/{len(opinions)}")
 
    # Group by justice and type
    by_justice_type = {}
    for op in filtered:
        key = (op["justice"], op["opinion_type"])
        by_justice_type.setdefault(key, []).append(op)
 
    # Apply max_per_type limit if set, prioritizing by opinion quality
    selected = []
    for (justice, op_type), ops in by_justice_type.items():
        # Sort by word count (longer opinions are generally more substantive)
        ops.sort(key=lambda x: x["word_count"], reverse=True)
        if max_per_type:
            ops = ops[:max_per_type]
        selected.extend(ops)
 
    print(f"  Selected {len(selected)} opinions for training")
 
    # Print breakdown
    print(f"\n  {'Justice':<15} {'Type':<25} {'Count':>5} {'Priority':>8}")
    print(f"  {'-'*55}")
    for (justice, op_type), ops in sorted(by_justice_type.items()):
        priority = OPINION_PRIORITY.get(op_type, 0.5)
        count = min(len(ops), max_per_type) if max_per_type else len(ops)
        print(f"  {justice:<15} {op_type:<25} {count:>5} {priority:>8.2f}")
 
    # Convert to training format
    examples = [make_training_example(op, mode=mode) for op in selected]
 
    # Shuffle and split
    random.seed(42)
    random.shuffle(examples)
    split_idx = int(len(examples) * train_split)
    train = examples[:split_idx]
    eval_set = examples[split_idx:]
 
    # Write output
    train_path = output_dir / "train.jsonl"
    eval_path = output_dir / "eval.jsonl"
 
    with open(train_path, "w") as f:
        for ex in train:
            f.write(json.dumps(ex) + "\n")
 
    with open(eval_path, "w") as f:
        for ex in eval_set:
            f.write(json.dumps(ex) + "\n")
 
    print(f"\n  ✅ Training set: {len(train)} examples → {train_path}")
    print(f"  ✅ Eval set:     {len(eval_set)} examples → {eval_path}")
 
    # Write per-justice files for targeted fine-tuning
    per_justice_dir = output_dir / "per_justice"
    per_justice_dir.mkdir(exist_ok=True)
 
    justices_in_data = set(op["justice"] for op in selected)
    for justice in justices_in_data:
        justice_examples = [
            make_training_example(op, mode=mode)
            for op in selected if op["justice"] == justice
        ]
        random.shuffle(justice_examples)
        j_split = int(len(justice_examples) * train_split)
 
        with open(per_justice_dir / f"{justice}_train.jsonl", "w") as f:
            for ex in justice_examples[:j_split]:
                f.write(json.dumps(ex) + "\n")
        with open(per_justice_dir / f"{justice}_eval.jsonl", "w") as f:
            for ex in justice_examples[j_split:]:
                f.write(json.dumps(ex) + "\n")
 
        print(f"  📂 {justice}: {j_split} train / {len(justice_examples) - j_split} eval")
 
 
def main():
    parser = argparse.ArgumentParser(
        description="Format scraped opinions for fine-tuning."
    )
    parser.add_argument("--input", default="./data/opinions", help="Input directory from scraper")
    parser.add_argument("--output", default="./data/training", help="Output directory for training data")
    parser.add_argument("--justice", type=str, help="Format only one justice")
    parser.add_argument("--split", type=float, default=0.9, help="Train/eval split ratio")
    parser.add_argument("--max-per-type", type=int, default=None, help="Max opinions per type per justice")
    parser.add_argument("--min-words", type=int, default=200, help="Minimum word count")
    parser.add_argument("--max-words", type=int, default=50000, help="Maximum word count")
    parser.add_argument("--mode", choices=["chat", "completion"], default="chat")
    args = parser.parse_args()
 
    input_dir = Path(args.input)
    output_dir = Path(args.output)
 
    if not input_dir.exists():
        print(f"❌ Input directory not found: {input_dir}")
        print("   Run scrape_opinions.py first.")
        return
 
    print("Loading opinions...")
    opinions = load_opinions(input_dir, justice=args.justice)
    print(f"Loaded {len(opinions)} opinions")
 
    print("\nFormatting for fine-tuning...")
    format_dataset(
        opinions,
        output_dir,
        train_split=args.split,
        max_per_type=args.max_per_type,
        min_words=args.min_words,
        max_words=args.max_words,
        mode=args.mode,
    )
 
 
if __name__ == "__main__":
    main()
