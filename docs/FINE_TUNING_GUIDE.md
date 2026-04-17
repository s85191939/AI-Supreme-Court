# Fine-Tuning Guide: Legal Priorities for the AI Supreme Court

**Purpose:** This document explains *which parts of our training data matter most* from a legal perspective, and why. Read this before making decisions about data weighting, filtering, or training strategy.

---

## TL;DR

If you only remember three things:

1. **Dissents and concurrences are more valuable than majority opinions** for capturing individual judicial voice. Weight them higher.
2. **Recent opinions (2018–present) matter more than older ones** because justices' styles and positions evolve, and the current Court's dynamics only crystallized in 2022.
3. **The issue area of a case determines which justice cares most.** Thomas will write very differently in a Second Amendment case vs. a patent case. We need to preserve this signal.

---

## Dataset Snapshot (as produced)

The pipeline has been run end-to-end. The numbers below describe the dataset we are actually training on, not a target.

- **Source:** CourtListener v4 REST API, scraped April 2026.
- **Raw records scraped:** 1,249 unique combined slip opinions across all 9 current justices (deduped by cluster).
- **After per-justice splitting:** 1,776 individual opinions (one record per justice per opinion section).
- **After word-count filter (200–50,000 words):** 1,733 training-eligible opinions.
- **Train / eval split (90/10):** **1,559 train** / **174 eval**.
- **Output location:** `data_collection/data/training/` (global splits) and `data_collection/data/training/per_justice/` (per-justice splits).

### Per-justice breakdown (post-split, before word-count filter)

| Justice | Total | majority | dissent | concurrence | conc. in judgment | conc. in part | conc. in part + dissent |
|---|---:|---:|---:|---:|---:|---:|---:|
| thomas    | 420 | 202 | 82 | 102 | 21 | 5 | 8 |
| sotomayor | 256 |  94 | 91 |  39 | 15 | 3 | 14 |
| gorsuch   | 229 |  75 | 65 |  51 | 22 | 9 | 7 |
| alito     | 199 |  82 | 63 |  31 | 17 | 0 | 6 |
| kavanaugh | 166 |  71 | 24 |  54 |  9 | 3 | 5 |
| kagan     | 140 |  87 | 42 |   7 |  3 | 1 | 0 |
| jackson   | 133 |  31 | 52 |  42 |  7 | 0 | 1 |
| roberts   | 124 |  98 | 10 |   6 |  4 | 1 | 5 |
| barrett   | 109 |  53 | 23 |  21 |  2 | 7 | 3 |

These distributions are sanity-checks: Thomas leads in solo concurrences (his signature move), Roberts leads in majorities with very few dissents (appropriate for a Chief), Sotomayor leads in dissents (the recent forceful-dissent trend), and Kagan has an unusually high ratio of majorities to separate writings (her institutionalism under the current alignment). If any of these looked wrong we'd suspect an attribution bug.

---

## Part 1: Why Opinion Type Matters More Than You'd Think

### The Hierarchy of Individual Voice

A Supreme Court opinion is not a single-author document in the way a blog post is. The opinion type tells you how much of the text reflects the *individual justice's* voice vs. institutional constraints:

| Opinion Type | Individual Voice | Why |
|---|---|---|
| **Solo concurrence** | ★★★★★ | The justice is writing entirely for themselves. No need to hold a coalition. This is the purest expression of their judicial philosophy. Thomas writes these constantly. |
| **Solo dissent** | ★★★★★ | Same as above — no coalition constraints. The justice is free to be as bold, creative, or idiosyncratic as they want. Jackson's dissent in *Students for Fair Admissions* is a prime example. |
| **Joined dissent** | ★★★★☆ | The author still has latitude, but they're writing for 2–4 other justices too. Still very individual — dissents are where justices are most "themselves." |
| **Concurrence in judgment** | ★★★★☆ | The justice agrees with the result but *not the reasoning*. These opinions often articulate a fundamentally different legal theory. Gold for training. |
| **Concurrence in part** | ★★★★☆ | Joins part of the majority but writes separately to disagree on specific issues. Very useful for understanding which issues a justice cares about. |
| **Regular concurrence** | ★★★☆☆ | Agrees with majority but wants to add something. Often methodological ("I join the opinion but write separately to note that originalist analysis also supports this result"). |
| **Majority opinion** | ★★☆☆☆ | The author must satisfy 4+ other justices. The writing gets sanded down. Interesting turns of phrase get removed. Bold positions get hedged. This is the most *institutionally* constrained type. Still useful but less distinctive. |
| **Per curiam / unanimous** | ★☆☆☆☆ | Often procedural, and explicitly *not* attributed to any individual justice. Low training value for our purposes. |

### Practical Implication

**Weight dissents and concurrences at ~1.5–2x the weight of majority opinions in your training mix.** If you're doing LoRA fine-tuning with limited compute, start with concurrences + dissents only and add majority opinions later if the model needs more data.

For each justice, the breakdown is roughly:
- Thomas: Tons of solo concurrences (he writes one in nearly every case). This is our richest corpus.
- Sotomayor: Many forceful dissents in recent terms as the Court has shifted right. Rich data.
- Kagan: Sharp dissents with distinctive wit. Fewer solo concurrences.
- Gorsuch: Interesting mix of majority opinions and unexpected crossover dissents.
- Jackson: Small corpus but every opinion is very distinctive (she's only been on the Court since 2022).
- Kavanaugh/Barrett: More majority opinions, fewer fiery separate writings. Harder to differentiate.
- Roberts: Writes the most majority opinions as Chief Justice. His individual voice shows most in rare dissents.
- Alito: Combative dissents are his hallmark; majority opinions are more workmanlike.

---

## Part 2: Issue Area as a Critical Feature

Justices don't write the same way about everything. The issue area of a case activates different parts of their judicial personality. This matters enormously for fine-tuning.

### Issue Areas Where Justices Are Most Distinctive

**Thomas** is most distinctive (and most prolific in separate writings) in:
- Second Amendment cases (extensive originalist historical analysis)
- Commerce Clause / federal power cases (argues for much narrower federal power)
- Establishment Clause (wants to overturn *Lemon v. Kurtzman* framework — and the Court basically did)
- Affirmative action / equal protection (strong opponent; wrote forcefully in *SFFA*)

**Sotomayor** is most distinctive in:
- Fourth Amendment / criminal procedure (passionate defender of defendants' rights)
- Immigration cases (detailed factual recitations about human impact)
- Qualified immunity (consistently argues it should be narrowed or eliminated)
- Racial discrimination (vivid, personal writing)

**Kagan** is most distinctive in:
- Administrative law / Chevron cases (defender of agency expertise, devastated by *Loper Bright*)
- Statutory interpretation (brilliant close reading of statutory text)
- First Amendment (nuanced, often finding government interest compelling)

**Gorsuch** is most distinctive in:
- Statutory interpretation (textualist, often with surprising results — see *Bostock*)
- Indian law / tribal sovereignty (consistently pro-tribal rights, unusual for a conservative)
- Criminal law / overcriminalization (skeptical of vague criminal statutes)
- Administrative law (led the charge against Chevron)

**Jackson** is most distinctive in:
- Equal protection / race (extensive Reconstruction-era historical analysis)
- Structural constitutional law (big-picture arguments about constitutional design)
- Criminal sentencing (from her experience as a former public defender and sentencing commissioner)

### Practical Implication

**Include the issue area as metadata in the training data.** The `format_for_finetuning.py` script includes the case name, which gives some signal, but ideally we'd also tag each opinion with its SCDB issue area code. If we cross-reference our CourtListener data with the Supreme Court Database (SCDB), we get issue area codes for free.

When generating predictions for a new case, the prompt should include the issue area so the model activates the right "mode" for each justice.

---

## Part 3: Temporal Weighting

### Why Recency Matters

The current Court's composition has only existed since **June 30, 2022** (when Jackson replaced Breyer). Before that:
- Pre-2020: No Barrett, no Jackson. Different dynamics entirely.
- 2020–2022: Barrett but no Jackson. Breyer still on the Court.
- 2022–present: The current nine.

Justices' positions also evolve. Roberts has shifted notably since 2020 — his *Dobbs* dissent signaled a different posture than his earlier tenure. Sotomayor's dissents have become more forceful. Thomas has become more willing to call for overruling precedent.

### Practical Implication

**Apply a recency weight to training examples.** Suggested approach:

```
weight = 1.0 if year >= 2022
weight = 0.8 if 2018 <= year < 2022
weight = 0.6 if 2010 <= year < 2018
weight = 0.4 if year < 2010
```

For Jackson and Barrett, who have short tenures, *every opinion is valuable* — don't filter any out.

For Thomas, who has been on the Court since 1991, you can afford to be more selective. Prioritize:
1. All opinions from the current Court composition (2022–present)
2. All solo concurrences from any era (these are always distinctive)
3. Opinions in his "signature" issue areas (listed above)
4. The rest in reverse chronological order to fill out the training set

---

## Part 4: What Makes a Good vs. Bad Training Example

### Include These (High Signal)

- **Opinions > 1,000 words:** Substantive analysis that reveals judicial reasoning patterns.
- **Opinions in divisive cases:** 5-4 or 6-3 decisions produce the most distinctive writing because the stakes are highest.
- **Bench opinions (read from the bench):** When a justice reads their dissent from the bench, it means they care deeply. These are almost always the most passionate and distinctive writings. Sotomayor, Kagan, and Jackson have done this multiple times recently.
- **Landmark cases:** Even majority opinions in landmark cases are useful because they show how a justice handles the highest-profile, most scrutinized writing.

### Exclude or Downweight These (Low Signal)

- **Opinions < 200 words:** Almost certainly procedural (denial of cert, stay orders, etc.). These don't reflect individual judicial voice.
- **Per curiam opinions:** Written by "the Court" rather than any individual justice. Exclude entirely.
- **Orders and summary dispositions:** Not opinions in the meaningful sense.
- **Very old opinions** (pre-2000 for Thomas; pre-2006 for Alito/Roberts): The justice may have written differently early in their tenure. Unless it's a landmark case, deprioritize.
- **Opinions where the justice joined but didn't author:** The `joined_by_ids` field tells you who *joined* an opinion, not who wrote it. Make sure you're training on opinions where `author_id` matches the justice, not just opinions they joined.

### Edge Cases

- **Opinions concurring in part and dissenting in part:** These are actually very valuable — they show a justice's reasoning at its most nuanced. Include at high priority.
- **Opinions "respecting" the denial of certiorari:** These are rare and fascinating — a justice writing about why a case *should* have been heard. They're some of the most individual expressions on the Court. Thomas writes these frequently. Include at high priority.
- **Plurality opinions:** Only plurality in the sense that no single opinion commands a majority. The plurality author's opinion still reflects their individual reasoning. Include at medium-high priority.

---

## Part 5: Data Quality Checklist

Before starting fine-tuning, verify:

- [ ] **Author attribution is correct.** Each opinion is tagged with the justice who *wrote* it, based on regex-split headers (`JUSTICE X delivered…`, `JUSTICE X, concurring`, etc.) rather than API metadata. Joint opinions authored by multiple current justices (e.g. the Dobbs joint dissent) are emitted once per co-author; "with whom JUSTICE Y joins" opinions are attributed only to the lead author.
- [ ] **No duplicate opinions.** The combined-blob dedupe happens in `split_opinions.py` by `cluster_id` before splitting. Each cluster contributes exactly one set of per-justice sections.
- [ ] **Text is clean.** Syllabus is stripped (everything before the first real section header). Running page headers (`THOMAS, J., concurring` / `Cite as: 597 U. S. ___`) are regex-stripped from body text. Remaining OCR artifacts in pre-2005 opinions were the main cause of the 371 unparseable cases.
- [ ] **Date metadata is preserved.** Each split record carries `date_filed` from the source cluster, ready for temporal weighting.

---

## Part 6: Augmentation Strategies (Stretch Goal)

If we have time, we can augment the training data:

1. **Oral argument behavior:** Justices' questions during oral argument reveal their concerns. We could fine-tune a separate "oral argument" model for each justice that helps predict their vote direction.

2. **Judicial philosophy documents:** Speeches, law review articles, and Senate confirmation testimony all reveal judicial philosophy. Thomas's speeches to the Federalist Society, Kagan's Harvard Law Review articles, etc.

3. **Comparative pairs:** For cases where we have both the majority and a dissent, we can create training examples that show the same case from two perspectives. This helps the model understand *why* justices disagree.

4. **SCDB metadata enrichment:** Cross-referencing with the Supreme Court Database gives us structured data on vote direction (liberal/conservative), legal provision involved, and case disposition — all useful for enriching prompts.

---

## Part 7: How the Data Pipeline Actually Works

The scrape is **done**. This section documents the pipeline so anyone re-running it understands what produced the training files and why each stage exists.

### Stage 1 — `scrape_opinions.py`

For each of the 9 current justices, queries CourtListener for all SCOTUS opinions with that justice as `author`, paginates, and writes the raw records to `data/opinions/<justice>/<justice>_opinions.jsonl`.

**Important surprise we hit:** CourtListener v4 stores modern SCOTUS slip opinions as a **single record of type `010combined`** per case. Even *Dobbs* — with its majority, three concurrences, and a joint dissent — comes back as one 463KB blob attributed to the lead majority author (Alito). The `sub_opinions` array on the cluster exists but only ever contains one entry. So our original plan of "fetch opinions, read the `type` field, route by author" was a dead end: every opinion we fetched came back as `combined` and every author field pointed at the lead majority author, losing the concurrences and dissents entirely.

We kept the per-author scraping step because each combined blob still contains *all* the opinions for that case — we just have to split them ourselves in stage 2.

### Stage 2 — `split_opinions.py`

Loads the raw per-author JSONL files, **dedupes by `cluster_id`** (so each combined blob is processed exactly once regardless of which justice's file it was pulled from), and regex-splits each blob on SCOTUS slip-opinion section headers. Headers it recognizes:

- `JUSTICE X delivered the opinion of the Court.` → majority
- `CHIEF JUSTICE ROBERTS delivered the opinion of the Court.` → majority
- `JUSTICE X, concurring.` → concurrence
- `JUSTICE X, concurring in the judgment.` → concurrence_in_judgment
- `JUSTICE X, concurring in part.` → concurrence_in_part
- `JUSTICE X, concurring in part and dissenting in part.` → concurrence_in_part_and_dissent
- `JUSTICE X, dissenting.` → dissent
- Joint variants: `JUSTICE A, JUSTICE B, and JUSTICE C, dissenting.` → emit one record per co-author
- Joined-but-not-authored variants: `JUSTICE A, with whom JUSTICE B joins, dissenting.` → emit record for A only (B joined but didn't write the text, so it's not part of B's voice)

Both slip-opinion format (all-caps `JUSTICE THOMAS`) and preliminary-print format (title-case `Justice Thomas`) are supported — we discovered during testing that the preliminary print uses mixed case, and the initial regex missed every pre-print case.

Everything before the first real section header is discarded as syllabus/reporter headmatter. `PER CURIAM` opinions are skipped (no individual attribution possible). Running page headers (`THOMAS, J., concurring` / `Opinion of the Court` / `Cite as: …`) are stripped from body text.

Output goes to `data/opinions_split/<justice>/<justice>_opinions.jsonl` with the same schema as stage 1, but now `opinion_type` is one of the real labels above and the `text` field contains only that justice's section.

### Stage 3 — `format_for_finetuning.py`

Loads the split output, applies the word-count filter (200–50,000), shuffles with seed 42, and writes chat-format JSONL to `data/training/`. System prompts come from the per-justice mega-prompts in the script (Part 2 of this guide should inform edits to those prompts). Both global and per-justice train/eval files are written.

---

## Part 8: Known Limitations

Things to know before training — some are fixable, some we're accepting.

### 1. Pre-2005 cases mostly fail to split (371 of 1,249)

The splitter relies on the modern slip-opinion header convention. Older opinions in CourtListener use different formatting (different pagination, different header styles, OCR artifacts from scanned volumes). Of the 1,249 combined blobs, 371 produced zero parseable sections.

**Who this affects most:** Thomas and Roberts — the two justices with pre-2005 tenure. Thomas has been on the Court since 1991 and Roberts since 2005, so a meaningful chunk of their early-career writing isn't in the training set. Alito joined in 2006 and is only marginally affected. The other six are unaffected.

**Is this a problem?** Per Part 3 (temporal weighting), pre-2010 opinions were already going to be weighted at 0.4–0.6. Losing the pre-2005 tail mostly means we lose data that would have been heavily downweighted anyway. Acceptable for now. If we want that data later, options include (a) writing a second splitter targeting the bound-volume format, or (b) pulling from the CourtListener bulk-data S3 dumps, which sometimes include separate opinion records for older cases.

### 2. Joint opinions are attributed to all co-authors

When the header is `JUSTICE BREYER, JUSTICE SOTOMAYOR, and JUSTICE KAGAN, dissenting` (Dobbs), the same ~23,000-word text is emitted once for Sotomayor and once for Kagan. Breyer is silently dropped because he's not on the current court.

**Why this is defensible:** Joint-authored opinions are genuinely co-written. Neither justice can claim the text is "theirs alone," but both voices are present in the prose. Training Kagan on a Sotomayor-led joint dissent is less accurate than training on a Kagan solo dissent, but more accurate than excluding the text entirely — and joint dissents are precisely the most distinctive, highest-signal writings in the dataset.

**Why it could bite us:** If two justices co-write many opinions together, the model will learn a blended voice rather than two distinct ones. In practice, joint dissents are rare enough (a few per term) that this shouldn't dominate, but it's worth spot-checking during eval whether "Kagan" and "Sotomayor" outputs start sounding identical.

**Mitigation if needed:** Apply a 0.5× weight to any opinion where the record's `header` field contains multiple current-justice names, so joint text contributes half as much as solo text per co-author.

### 3. Lead-author-only attribution for "with whom … joins" opinions

The opposite case: `JUSTICE GORSUCH, with whom JUSTICE THOMAS joins, concurring` is attributed only to Gorsuch, even though Thomas's name is on it. This is the correct call for voice fine-tuning (Thomas joined, didn't write), but it means you can't use the dataset to answer "which other justices does Thomas tend to align with" — use the original CourtListener `joined_by` metadata for that downstream task.

### 4. No per-opinion issue-area tags

Part 2 of this guide argues issue area is critical, and I still believe it. But the current pipeline doesn't include SCDB issue-area codes — we'd need a separate step that cross-references our `cluster_id` values against the SCDB. Flagged as a stretch goal; for the first training run, the case name in the user prompt is our only issue-area signal.

### 5. "Combined" records where splitting succeeded but the majority is missing

A handful of cases split cleanly into 2–3 separate writings but the majority section isn't recognized (e.g., because the `delivered the opinion` header was OCR-corrupted). The per-justice counts above reflect what we got, not what exists. Spot-checking Dobbs, Cox v. Sony, and SFFA showed complete splits, so this is expected to be rare, but don't be surprised if a specific famous case is missing a majority record.

---

## Appendix: Useful External Resources

- **Supreme Court Database (SCDB):** http://scdb.wustl.edu — Structured data with issue area codes, vote counts, opinion authors.
- **Oyez:** https://www.oyez.org — Oral argument transcripts with speaker attribution.
- **SCOTUSblog:** https://www.scotusblog.com — Case analysis, merit briefs, amicus briefs.
- **CourtListener API docs:** https://www.courtlistener.com/help/api/rest/case-law/
- **CourtListener bulk data:** https://www.courtlistener.com/help/api/bulk-data/ — PostgreSQL dumps, updated quarterly. Download from S3 with: `aws s3 sync --no-sign-request s3://com-courtlistener-storage/bulk-data/ .`