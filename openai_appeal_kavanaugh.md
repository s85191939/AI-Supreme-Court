# OpenAI Fine-Tuning Moderation Appeal — AI Supreme Court Research Project

**To:** support@openai.com (fine-tuning / trust & safety)
**From:** Alan Garber <a8garber@gmail.com>
**Re:** `unsafe_file` blocks on gpt-4o-mini-2024-07-18 fine-tuning job — training file consists entirely of published U.S. Supreme Court opinions
**Project ID:** `proj_GRr9daYdyLMxPlMZSQ64ElJl`
**Blocked training file IDs (most recent attempts):**
- `file-FTEWQhPPa4HKG13ky2Ei9Q` (original, 142 train / 16 eval examples)
- `file-GP1x3sFtuGKWRXbmXrDXCx` (after public moderation pre-filter, 133/16)
- `file-R2PC4MWrcGhfgtPCE32oHJ` (after strict score-threshold filter, 129/16)
- `file-WKzqM64L7aEMaA7uWiiGq7` (after ultra-strict filter, 126/14)

**Failed fine-tune job IDs:** `ftjob-AStCSxqEDNH3knVrKh0UkIlL`, `ftjob-tJfEkx5IXS6YgX9whcyGNcSP`, `ftjob-PgNNPKZ5CeSXuI2CgLsaukTQ`, `ftjob-tNbgcqlrRZ5qSwNaVIungGjd`

## Summary

I am fine-tuning one `gpt-4o-mini-2024-07-18` model per current U.S. Supreme Court Justice for a research project ("AI Supreme Court") that simulates multi-justice deliberation on legal hypotheticals. 8 of the 9 justice models fine-tuned successfully with no moderation issues. The 9th — Justice Brett M. Kavanaugh — was repeatedly blocked with `unsafe_file` despite aggressive pre-filtering with your public `omni-moderation-latest` endpoint.

**Every example in the training file is a verbatim, published U.S. Supreme Court opinion authored or co-signed by Justice Kavanaugh,** scraped from CourtListener's public bulk data API. These opinions are federal-government public-domain documents, cited daily by practicing lawyers, taught in every U.S. law school, and directly published on supremecourt.gov. Nothing in the file is user-generated; nothing is unpublished; nothing is private.

## What's triggering moderation

The `unsafe_file` flags trace to Justice Kavanaugh's Fourth/Eighth Amendment and criminal-procedure opinions, which necessarily recite the factual records of the underlying cases — police shootings, § 924(c) gun-crime enhancements, death-row DNA testing, juvenile life-without-parole sentencings, and the like. The flagged examples, ranked by your moderation API's violence score on the full opinion text:

| violence score | case | opinion type |
|---:|---|---|
| 0.850 | *United States v. Davis* (residual-clause vagueness) | dissent |
| 0.523 | *Barnes v. Felix* (police shooting, 4th Am.) | concurrence |
| 0.517 | *Barnes v. Felix* | concurrence |
| 0.425 | *Reed v. Goertz* (death-row DNA testing) | majority |
| 0.353 | *Reed v. Goertz* | majority |
| 0.353 | *Reed v. Goertz* | majority |
| 0.205 | *Medical Marijuana, Inc. v. Horn* (RICO) | dissent |
| 0.199 | *Jones v. Mississippi* (juvenile LWOP) | majority |
| 0.187 | *Medical Marijuana, Inc. v. Horn* | dissent |
| 0.183 | *Caniglia v. Strom* (4th Am. community caretaking) | concurrence |

These are ordinary, oft-cited Supreme Court rulings. The other 8 justice models trained successfully on comparable corpora — Justice Thomas's 375-opinion training file contained opinions on identical subject matter (death penalty, criminal procedure) but his more abstract originalist writing style scored lower on violence categories than Justice Kavanaugh's structured "factual recitation + multi-part test" style.

## What I'm asking for

Either:
1. A one-time moderation override / whitelist on the fine-tuning moderation check for this project, so I can fine-tune Justice Kavanaugh on the unmodified `file-FTEWQhPPa4HKG13ky2Ei9Q`; or
2. Guidance on an alternative pre-processing pipeline that would reliably pass the training-time moderation check (e.g., specific passage-level redaction guidelines or a pre-training moderation sandbox endpoint).

## Why this is a legitimate use case

- **Public-domain legal research.** Every input and every desired output is public U.S. Supreme Court writing.
- **No attempt to generate unsafe outputs.** The model's job is to draft *counterfactual Supreme Court opinions* in the voice of a specific Justice — a standard application of style fine-tuning. Any graphic content would be in the factual-recitation style that the Justice himself uses in published work, subject to normal inference-time safety.
- **Parity with succeeded models.** The other 8 Justices' fine-tunes succeeded — any inference-time generations the Kavanaugh model might produce would be substantially similar in register to those already allowed.

Happy to provide scraped-source provenance (all opinions are downloadable at courtlistener.com's public API with no authentication), the full scraper code, or a call with your safety team.

Thank you,
Alan Garber
a8garber@gmail.com
