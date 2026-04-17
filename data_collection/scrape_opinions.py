"""
AI Supreme Court — CourtListener Opinion Scraper
=================================================
 
Scrapes all SCOTUS opinions authored by current justices from CourtListener's
REST API (v4). Organizes output by justice and opinion type (majority,
concurrence, dissent) for downstream fine-tuning.
 
Prerequisites:
    1. Create a free account at https://www.courtlistener.com/
    2. Get your API token from your profile page
    3. Set it as an environment variable:
       export COURTLISTENER_TOKEN="your-token-here"
 
Usage:
    python scrape_opinions.py                    # Scrape all justices
    python scrape_opinions.py --justice thomas    # Scrape one justice
    python scrape_opinions.py --dry-run           # Preview without writing
    python scrape_opinions.py --output ./data     # Custom output directory
 
Rate limits: CourtListener allows ~5,000 requests/day for free accounts.
The script includes built-in throttling (0.5s between requests) to stay
well within limits. A full scrape of all 9 justices takes ~2-3 hours.
"""
 
import argparse
import json
import os
import sys
import time
from dataclasses import dataclass, asdict
from pathlib import Path
from typing import Optional
 
import requests
 
# ---------------------------------------------------------------------------
# Configuration
# ---------------------------------------------------------------------------
 
BASE_URL = "https://www.courtlistener.com/api/rest/v4"
REQUEST_DELAY = 0.5  # seconds between API calls
 
# CourtListener opinion type codes → human-readable labels
OPINION_TYPE_MAP = {
    "010combined": "combined",
    "015unamimous": "unanimous",      # note: CL has a typo in their schema
    "020lead": "majority",
    "025plurality": "plurality",
    "030concurrence": "concurrence",
    "035concurrenceinpart": "concurrence_in_part",
    "040dissent": "dissent",
    "050addendum": "addendum",
    "060remittitur": "remittitur",
    "070rehearing": "rehearing",
    "080onthemerits": "on_the_merits",
    "090onmotiontostrike": "on_motion_to_strike",
}
 
# The types we care about most for fine-tuning (in priority order)
PRIORITY_TYPES = {"040dissent", "030concurrence", "035concurrenceinpart", "020lead", "025plurality"}
 
# Current SCOTUS justices — we'll resolve their CourtListener person IDs
# at runtime via the People API. These are search parameters.
JUSTICES = [
    {"name_first": "John", "name_last": "Roberts", "short_name": "roberts"},
    {"name_first": "Clarence", "name_last": "Thomas", "short_name": "thomas"},
    {"name_first": "Samuel", "name_last": "Alito", "short_name": "alito"},
    {"name_first": "Sonia", "name_last": "Sotomayor", "short_name": "sotomayor"},
    {"name_first": "Elena", "name_last": "Kagan", "short_name": "kagan"},
    {"name_first": "Neil", "name_last": "Gorsuch", "short_name": "gorsuch"},
    {"name_first": "Brett", "name_last": "Kavanaugh", "short_name": "kavanaugh"},
    {"name_first": "Amy", "name_last": "Barrett", "short_name": "barrett"},
    {"name_first": "Ketanji", "name_last": "Jackson", "short_name": "jackson"},
]
 
 
@dataclass
class ScrapedOpinion:
    """A single scraped opinion with metadata."""
    justice: str
    opinion_id: int
    cluster_id: int
    case_name: str
    date_filed: str
    docket_number: str
    opinion_type: str          # human-readable label
    opinion_type_code: str     # raw CourtListener code
    joined_by_ids: list[int]
    text: str                  # cleaned opinion text
    word_count: int
    source_url: str
 
 
class CourtListenerClient:
    """Thin wrapper around the CourtListener REST API."""
 
    def __init__(self, token: str):
        self.session = requests.Session()
        self.session.headers.update({
            "Authorization": f"Token {token}",
            "Accept": "application/json",
        })
        self._request_count = 0
 
    def _get(self, url: str, params: Optional[dict] = None, _attempt: int = 1) -> dict:
        """Make a throttled GET request with retry on transient failures."""
        time.sleep(REQUEST_DELAY)
        self._request_count += 1
        try:
            resp = self.session.get(url, params=params, timeout=30)
        except (requests.exceptions.Timeout, requests.exceptions.ConnectionError) as e:
            if _attempt >= 5:
                raise
            backoff = 2 ** _attempt
            print(f"  ⚠️  Network error ({type(e).__name__}); retry {_attempt}/4 in {backoff}s...", flush=True)
            time.sleep(backoff)
            return self._get(url, params, _attempt=_attempt + 1)
        if resp.status_code == 429:
            retry_after = int(resp.headers.get("Retry-After", 60))
            print(f"  ⏳ Rate limited. Waiting {retry_after}s...", flush=True)
            time.sleep(retry_after)
            return self._get(url, params, _attempt=_attempt)
        if 500 <= resp.status_code < 600 and _attempt < 5:
            backoff = 2 ** _attempt
            print(f"  ⚠️  Server {resp.status_code}; retry {_attempt}/4 in {backoff}s...", flush=True)
            time.sleep(backoff)
            return self._get(url, params, _attempt=_attempt + 1)
        resp.raise_for_status()
        return resp.json()
 
    def find_justice_id(self, name_first: str, name_last: str) -> Optional[int]:
        """
        Look up a SCOTUS justice's CourtListener person ID.
        Filters by name and position on the Supreme Court.
        """
        data = self._get(f"{BASE_URL}/people/", params={
            "name_first": name_first,
            "name_last": name_last,
            "positions__court__id": "scotus",
            "positions__position_type": "jus",  # Justice
        })
        results = data.get("results", [])
        if not results:
            # Try broader search without position_type filter
            data = self._get(f"{BASE_URL}/people/", params={
                "name_first": name_first,
                "name_last": name_last,
                "positions__court__id": "scotus",
            })
            results = data.get("results", [])
 
        if not results:
            return None
 
        # If multiple results, pick the one with a SCOTUS position
        # (shouldn't happen with the court filter, but be safe)
        for person in results:
            person_id = person.get("id")
            if person_id:
                return person_id
 
        return results[0].get("id") if results else None
 
    def get_opinions_by_author(self, author_id: int) -> list[dict]:
        """
        Fetch all SCOTUS opinions authored by a given justice.
        Handles pagination automatically.
        """
        opinions = []
        url = f"{BASE_URL}/opinions/"
        params = {
            "author": author_id,
            "cluster__docket__court": "scotus",
            "order_by": "-cluster__date_filed",
        }
 
        page = 1
        while url:
            print(f"    Fetching page {page}...")
            data = self._get(url, params=params if page == 1 else None)
            results = data.get("results", [])
            opinions.extend(results)
            url = data.get("next")  # pagination URL
            page += 1
            # Safety valve
            if page > 200:
                print("    ⚠️  Hit 200-page limit, stopping pagination")
                break
 
        return opinions
 
    def get_cluster(self, cluster_url: str) -> dict:
        """Fetch cluster metadata (case name, date, docket number)."""
        return self._get(cluster_url)
 
    @property
    def request_count(self) -> int:
        return self._request_count
 
 
def extract_text(opinion: dict) -> str:
    """
    Extract the best available text from an opinion object.
    CourtListener stores text in multiple formats; we prefer them in this order.
    """
    # Priority order: html_lawbox > html_columbia > html > plain_text > xml_harvard
    for field in ["html_lawbox", "html_columbia", "html", "plain_text", "xml_harvard"]:
        text = opinion.get(field, "")
        if text and text.strip():
            return clean_text(text, is_html=(field != "plain_text"))
    return ""
 
 
def clean_text(text: str, is_html: bool = False) -> str:
    """
    Clean opinion text for fine-tuning.
    Strips HTML tags, normalizes whitespace, removes boilerplate headers.
    """
    if is_html:
        # Simple HTML tag stripping (avoid heavy dependency on beautifulsoup
        # for this step; we can add it later if needed)
        import re
        text = re.sub(r"<[^>]+>", "", text)
        text = text.replace("&amp;", "&")
        text = text.replace("&lt;", "<")
        text = text.replace("&gt;", ">")
        text = text.replace("&nbsp;", " ")
        text = text.replace("&#x27;", "'")
        text = text.replace("&quot;", '"')
 
    # Normalize whitespace
    import re
    text = re.sub(r"\n{3,}", "\n\n", text)
    text = re.sub(r" {2,}", " ", text)
    text = text.strip()
 
    return text
 
 
def scrape_justice(
    client: CourtListenerClient,
    justice_info: dict,
    output_dir: Path,
    dry_run: bool = False,
) -> dict:
    """
    Scrape all opinions for a single justice.
    Returns summary statistics.
    """
    name = f"{justice_info['name_first']} {justice_info['name_last']}"
    short = justice_info["short_name"]
    print(f"\n{'='*60}")
    print(f"  Scraping opinions for Justice {name}")
    print(f"{'='*60}")
 
    # Step 1: Resolve person ID
    print(f"  Looking up CourtListener person ID...")
    person_id = client.find_justice_id(
        justice_info["name_first"],
        justice_info["name_last"],
    )
    if not person_id:
        print(f"  ❌ Could not find {name} in CourtListener. Skipping.")
        return {"justice": short, "error": "not_found", "opinions": 0}
 
    print(f"  ✅ Found: person ID = {person_id}")
 
    # Step 2: Fetch all opinions
    print(f"  Fetching opinions...")
    raw_opinions = client.get_opinions_by_author(person_id)
    print(f"  Found {len(raw_opinions)} raw opinion records")
 
    # Step 3: Process each opinion
    justice_dir = output_dir / short
    justice_dir.mkdir(parents=True, exist_ok=True)
 
    processed = []
    type_counts = {}
    skipped_empty = 0
 
    for i, op in enumerate(raw_opinions):
        op_type_code = op.get("type", "unknown")
        op_type = OPINION_TYPE_MAP.get(op_type_code, op_type_code)
        type_counts[op_type] = type_counts.get(op_type, 0) + 1
 
        # Extract text
        text = extract_text(op)
        if not text or len(text) < 100:
            skipped_empty += 1
            continue
 
        # Get cluster metadata (case name, date, etc.)
        cluster_url = op.get("cluster")
        case_name = "Unknown"
        date_filed = "Unknown"
        docket_number = "Unknown"
 
        if cluster_url and not dry_run:
            print(f"    [{i + 1}/{len(raw_opinions)}] fetching cluster {cluster_url}", flush=True)
            try:
                cluster = client.get_cluster(cluster_url)
                case_name = cluster.get("case_name", "Unknown")
                date_filed = cluster.get("date_filed", "Unknown")
                docket_number = cluster.get("docket_number", "Unknown")
            except Exception as e:
                print(f"    ⚠️  Could not fetch cluster for opinion {op['id']}: {e}")
 
        opinion = ScrapedOpinion(
            justice=short,
            opinion_id=op["id"],
            cluster_id=_extract_id_from_url(cluster_url) if cluster_url else 0,
            case_name=case_name,
            date_filed=date_filed,
            docket_number=docket_number,
            opinion_type=op_type,
            opinion_type_code=op_type_code,
            joined_by_ids=op.get("joined_by_ids") or op.get("joined_by") or [],
            text=text,
            word_count=len(text.split()),
            source_url=f"https://www.courtlistener.com/opinion/{op['id']}/",
        )
        processed.append(opinion)
 
        print(f"    [{i + 1}/{len(raw_opinions)}] {op_type} — {case_name[:60]} ({len(text.split())} words)", flush=True)
 
    # Step 4: Write output
    if not dry_run:
        # Write all opinions as a single JSONL file (one JSON object per line)
        jsonl_path = justice_dir / f"{short}_opinions.jsonl"
        with open(jsonl_path, "w") as f:
            for op in processed:
                f.write(json.dumps(asdict(op)) + "\n")
 
        # Also write a summary/index file
        summary_path = justice_dir / f"{short}_summary.json"
        summary = {
            "justice": name,
            "short_name": short,
            "person_id": person_id,
            "total_opinions": len(processed),
            "skipped_empty": skipped_empty,
            "type_breakdown": type_counts,
            "date_range": {
                "earliest": processed[-1].date_filed if processed else None,
                "latest": processed[0].date_filed if processed else None,
            },
            "total_words": sum(op.word_count for op in processed),
        }
        with open(summary_path, "w") as f:
            json.dump(summary, f, indent=2)
 
        # Write separate files by opinion type for convenience
        for op_type in set(op.opinion_type for op in processed):
            type_opinions = [op for op in processed if op.opinion_type == op_type]
            type_path = justice_dir / f"{short}_{op_type}.jsonl"
            with open(type_path, "w") as f:
                for op in type_opinions:
                    f.write(json.dumps(asdict(op)) + "\n")
 
    print(f"\n  📊 Results for {name}:")
    print(f"     Total opinions: {len(processed)}")
    print(f"     Skipped (empty/short): {skipped_empty}")
    print(f"     Type breakdown:")
    for t, count in sorted(type_counts.items(), key=lambda x: -x[1]):
        print(f"       {t}: {count}")
    if processed:
        total_words = sum(op.word_count for op in processed)
        print(f"     Total words: {total_words:,}")
        print(f"     Avg words/opinion: {total_words // len(processed):,}")
 
    return {
        "justice": short,
        "person_id": person_id,
        "total_opinions": len(processed),
        "type_breakdown": type_counts,
    }
 
 
def _extract_id_from_url(url: str) -> int:
    """Extract numeric ID from a CourtListener API URL."""
    if not url:
        return 0
    parts = url.rstrip("/").split("/")
    for part in reversed(parts):
        if part.isdigit():
            return int(part)
    return 0
 
 
def main():
    parser = argparse.ArgumentParser(
        description="Scrape SCOTUS opinions from CourtListener for fine-tuning."
    )
    parser.add_argument(
        "--justice",
        type=str,
        help="Scrape only one justice (use short name: roberts, thomas, etc.)",
    )
    parser.add_argument(
        "--output",
        type=str,
        default="./data/opinions",
        help="Output directory (default: ./data/opinions)",
    )
    parser.add_argument(
        "--dry-run",
        action="store_true",
        help="Preview what would be scraped without writing files or fetching clusters",
    )
    parser.add_argument(
        "--token",
        type=str,
        default=None,
        help="CourtListener API token (or set COURTLISTENER_TOKEN env var)",
    )
    args = parser.parse_args()
 
    # Resolve token
    token = args.token or os.environ.get("COURTLISTENER_TOKEN")
    if not token:
        print("❌ No API token provided.")
        print("   Set COURTLISTENER_TOKEN env var or pass --token")
        print("   Get a free token at: https://www.courtlistener.com/")
        sys.exit(1)
 
    output_dir = Path(args.output)
    output_dir.mkdir(parents=True, exist_ok=True)
 
    client = CourtListenerClient(token)
 
    # Determine which justices to scrape
    if args.justice:
        targets = [j for j in JUSTICES if j["short_name"] == args.justice.lower()]
        if not targets:
            valid = ", ".join(j["short_name"] for j in JUSTICES)
            print(f"❌ Unknown justice '{args.justice}'. Valid: {valid}")
            sys.exit(1)
    else:
        targets = JUSTICES
 
    # Scrape
    results = []
    for justice_info in targets:
        short = justice_info["short_name"]
        existing = output_dir / short / f"{short}_opinions.jsonl"
        if existing.exists() and not args.dry_run:
            print(f"\n  ⏭  Skipping {short} — already scraped ({existing})")
            results.append({"justice": short, "skipped": True})
            continue
        result = scrape_justice(client, justice_info, output_dir, dry_run=args.dry_run)
        results.append(result)
 
    # Final summary
    print(f"\n{'='*60}")
    print(f"  SCRAPE COMPLETE")
    print(f"{'='*60}")
    print(f"  Total API requests: {client.request_count}")
    print(f"  Output directory: {output_dir.resolve()}")
    for r in results:
        status = f"{r['total_opinions']} opinions" if "total_opinions" in r else r.get("error", "?")
        print(f"    {r['justice']}: {status}")
 
    # Write overall manifest
    if not args.dry_run:
        manifest_path = output_dir / "manifest.json"
        with open(manifest_path, "w") as f:
            json.dump({
                "scrape_date": time.strftime("%Y-%m-%d %H:%M:%S"),
                "justices": results,
            }, f, indent=2)
        print(f"\n  Manifest written to: {manifest_path}")
 
 
if __name__ == "__main__":
    main()