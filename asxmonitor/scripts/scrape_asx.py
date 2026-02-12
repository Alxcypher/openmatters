"""Scrape today's ASX announcements and store them in a SQLite database."""

import argparse
import logging
import sqlite3
import sys
import time
from datetime import date
from pathlib import Path

import requests
import yfinance as yf
from bs4 import BeautifulSoup, Tag

BASE_URL = "https://www.asx.com.au"
ANNOUNCEMENTS_URL = f"{BASE_URL}/asx/v2/statistics/todayAnns.do"
COMPANY_API_URL = "https://asx.api.markitdigital.com/asx-research/1.0/companies/{}/header"
DB_PATH = Path(__file__).resolve().parent.parent / "data" / "announcements.db"
LOOKUP_DELAY = 0.15  # seconds between API calls to avoid rate-limiting
YFINANCE_BATCH_SIZE = 20  # tickers per yfinance batch request

CAP_TIERS = [
    (300_000_000, "Micro"),       # < $300M
    (2_000_000_000, "Small"),     # $300M – $2B
    (10_000_000_000, "Mid"),      # $2B – $10B
]
CAP_TIER_LARGE = "Large"          # > $10B

HEADERS = {
    "User-Agent": (
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
        "AppleWebKit/537.36 (KHTML, like Gecko) "
        "Chrome/120.0.0.0 Safari/537.36"
    ),
    "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
    "Accept-Language": "en-AU,en;q=0.9",
    "Referer": "https://www.asx.com.au/",
}

LOG_PATH = Path(__file__).resolve().parent.parent / "scraper.log"
LOG_FORMAT = "%(asctime)s [%(levelname)s] %(message)s"

log = logging.getLogger("asx_scraper")


def setup_logging() -> None:
    """Configure logging to both console and scraper.log."""
    log.setLevel(logging.INFO)
    if log.handlers:
        return
    console = logging.StreamHandler()
    console.setFormatter(logging.Formatter(LOG_FORMAT))
    log.addHandler(console)
    file_handler = logging.FileHandler(LOG_PATH, encoding="utf-8")
    file_handler.setFormatter(logging.Formatter(LOG_FORMAT))
    log.addHandler(file_handler)


def init_db(db_path: Path) -> sqlite3.Connection:
    """Create the database and tables if they don't exist."""
    db_path.parent.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(db_path)
    conn.execute(
        """
        CREATE TABLE IF NOT EXISTS announcements (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            ticker TEXT NOT NULL,
            company_name TEXT NOT NULL DEFAULT '',
            headline TEXT NOT NULL,
            time_posted TEXT NOT NULL,
            price_sensitive INTEGER NOT NULL DEFAULT 0,
            pdf_link TEXT,
            market_cap INTEGER,
            cap_tier TEXT NOT NULL DEFAULT '',
            sentiment_score INTEGER,
            key_figure TEXT,
            price_impact TEXT,
            ai_summary TEXT,
            category TEXT,
            category_confidence REAL,
            signal_score REAL,
            date_scraped TEXT NOT NULL,
            UNIQUE(ticker, headline, time_posted, date_scraped)
        )
        """
    )
    conn.execute(
        """
        CREATE TABLE IF NOT EXISTS company_cache (
            ticker TEXT PRIMARY KEY,
            company_name TEXT NOT NULL,
            market_cap INTEGER,
            cap_tier TEXT NOT NULL DEFAULT '',
            last_updated TEXT NOT NULL DEFAULT ''
        )
        """
    )
    # Migrate existing company_cache rows if columns are missing
    cols = {r[1] for r in conn.execute("PRAGMA table_info(company_cache)").fetchall()}
    if "market_cap" not in cols:
        conn.execute("ALTER TABLE company_cache ADD COLUMN market_cap INTEGER")
    if "cap_tier" not in cols:
        conn.execute("ALTER TABLE company_cache ADD COLUMN cap_tier TEXT NOT NULL DEFAULT ''")
    if "last_updated" not in cols:
        conn.execute("ALTER TABLE company_cache ADD COLUMN last_updated TEXT NOT NULL DEFAULT ''")
    # Migrate existing announcements rows if AI analysis columns are missing
    ann_cols = {r[1] for r in conn.execute("PRAGMA table_info(announcements)").fetchall()}
    if "sentiment_score" not in ann_cols:
        conn.execute("ALTER TABLE announcements ADD COLUMN sentiment_score INTEGER")
    if "key_figure" not in ann_cols:
        conn.execute("ALTER TABLE announcements ADD COLUMN key_figure TEXT")
    if "price_impact" not in ann_cols:
        conn.execute("ALTER TABLE announcements ADD COLUMN price_impact TEXT")
    if "ai_summary" not in ann_cols:
        conn.execute("ALTER TABLE announcements ADD COLUMN ai_summary TEXT")
    if "category" not in ann_cols:
        conn.execute("ALTER TABLE announcements ADD COLUMN category TEXT")
    if "category_confidence" not in ann_cols:
        conn.execute("ALTER TABLE announcements ADD COLUMN category_confidence REAL")
    if "signal_score" not in ann_cols:
        conn.execute("ALTER TABLE announcements ADD COLUMN signal_score REAL")
    conn.commit()
    return conn


def fetch_page() -> str:
    """Fetch the announcements page HTML."""
    log.info("Fetching %s", ANNOUNCEMENTS_URL)
    resp = requests.get(ANNOUNCEMENTS_URL, headers=HEADERS, timeout=30)
    resp.raise_for_status()
    return resp.text


def _fetch_company_name(ticker: str) -> str:
    """Look up a company name from the ASX research API."""
    try:
        resp = requests.get(
            COMPANY_API_URL.format(ticker),
            headers=HEADERS,
            timeout=10,
        )
        if resp.status_code == 200:
            return resp.json()["data"]["displayName"]
    except (requests.RequestException, KeyError, ValueError):
        pass
    return ""


def resolve_company_names(
    conn: sqlite3.Connection, tickers: set[str]
) -> dict[str, str]:
    """Return a {ticker: company_name} mapping, using the cache where possible.

    Unknown tickers are fetched from the ASX API and cached for future runs.
    """
    # Load existing cache entries
    placeholders = ",".join("?" for _ in tickers)
    rows = conn.execute(
        f"SELECT ticker, company_name FROM company_cache WHERE ticker IN ({placeholders})",
        list(tickers),
    ).fetchall()
    cache = dict(rows)

    missing = tickers - cache.keys()
    if missing:
        log.info("Looking up company names for %d new tickers ...", len(missing))

    for i, ticker in enumerate(sorted(missing), 1):
        name = _fetch_company_name(ticker)
        cache[ticker] = name
        conn.execute(
            "INSERT OR REPLACE INTO company_cache (ticker, company_name) VALUES (?, ?)",
            (ticker, name),
        )
        if i % 50 == 0:
            log.info("  ... looked up %d / %d tickers", i, len(missing))
            conn.commit()
        time.sleep(LOOKUP_DELAY)

    conn.commit()
    if missing:
        found = sum(1 for t in missing if cache[t])
        log.info("Resolved %d / %d new tickers", found, len(missing))
    return cache


def classify_cap_tier(market_cap: int | None) -> str:
    """Classify a market cap value into a size tier."""
    if market_cap is None:
        return ""
    for threshold, label in CAP_TIERS:
        if market_cap < threshold:
            return label
    return CAP_TIER_LARGE


def resolve_market_caps(
    conn: sqlite3.Connection, tickers: set[str]
) -> dict[str, dict]:
    """Return {ticker: {"market_cap": int|None, "cap_tier": str}}.

    Uses the company_cache table.  Only fetches from yfinance when a ticker has
    no cached market_cap *or* the cache is from a previous day.
    """
    today = date.today().isoformat()

    placeholders = ",".join("?" for _ in tickers)
    rows = conn.execute(
        f"SELECT ticker, market_cap, cap_tier, last_updated FROM company_cache WHERE ticker IN ({placeholders})",
        list(tickers),
    ).fetchall()

    cache: dict[str, dict] = {}
    stale: set[str] = set()
    for ticker, mc, tier, updated in rows:
        if updated == today:
            cache[ticker] = {"market_cap": mc, "cap_tier": tier}
        else:
            stale.add(ticker)

    missing = (tickers - cache.keys()) | stale
    if not missing:
        return cache

    log.info("Fetching market caps for %d tickers via yfinance ...", len(missing))
    sorted_missing = sorted(missing)

    for batch_start in range(0, len(sorted_missing), YFINANCE_BATCH_SIZE):
        batch = sorted_missing[batch_start : batch_start + YFINANCE_BATCH_SIZE]
        symbols = " ".join(f"{t}.AX" for t in batch)
        try:
            tickers_obj = yf.Tickers(symbols)
            for sym, tk in tickers_obj.tickers.items():
                asx_ticker = sym.replace(".AX", "")
                try:
                    mc = tk.info.get("marketCap")
                except Exception:
                    mc = None
                tier = classify_cap_tier(mc)
                cache[asx_ticker] = {"market_cap": mc, "cap_tier": tier}
                conn.execute(
                    """UPDATE company_cache
                       SET market_cap = ?, cap_tier = ?, last_updated = ?
                       WHERE ticker = ?""",
                    (mc, tier, today, asx_ticker),
                )
        except Exception:
            log.exception("yfinance batch failed for: %s", ", ".join(batch))

        # Mark any batch tickers not returned by yfinance as checked today
        for t in batch:
            if t not in cache:
                cache[t] = {"market_cap": None, "cap_tier": ""}
                conn.execute(
                    """UPDATE company_cache
                       SET market_cap = NULL, cap_tier = '', last_updated = ?
                       WHERE ticker = ?""",
                    (today, t),
                )

        done = min(batch_start + YFINANCE_BATCH_SIZE, len(sorted_missing))
        if done < len(sorted_missing):
            log.info("  ... fetched %d / %d tickers", done, len(sorted_missing))

    conn.commit()
    resolved = sum(1 for v in cache.values() if v["market_cap"] is not None)
    log.info("Market caps resolved: %d / %d tickers", resolved, len(tickers))

    # Fill any tickers that weren't returned by yfinance at all
    for t in tickers:
        cache.setdefault(t, {"market_cap": None, "cap_tier": ""})

    return cache


def _extract_headline(cell: Tag) -> tuple[str, str]:
    """Extract clean headline text and PDF link from the headline cell.

    Returns (headline, pdf_link).
    """
    link = cell.find("a", href=True)
    if not link:
        return cell.get_text(strip=True), ""

    href = link["href"]
    pdf_link = href if href.startswith("http") else BASE_URL + href

    # Remove page-count and filesize spans before extracting text
    for span in link.find_all("span", class_=["page", "filesize"]):
        span.decompose()
    for img in link.find_all("img"):
        img.decompose()

    headline = link.get_text(strip=True)
    return headline, pdf_link


def parse_announcements(html: str) -> list[dict]:
    """Parse announcement rows from the HTML table.

    Page columns: ASX Code | Date (with time) | Price sens. | Headline
    """
    soup = BeautifulSoup(html, "html.parser")

    table = soup.find("table")
    if table is None:
        log.warning("Could not locate the announcements table on the page")
        return []

    rows = table.find_all("tr")[1:]  # skip header row
    announcements = []

    for row in rows:
        cells = row.find_all("td")
        if len(cells) < 4:
            continue

        # Column 0: ASX Code (ticker)
        ticker = cells[0].get_text(strip=True)
        if not ticker:
            continue

        # Column 1: Date + time
        # Date text is bare, time is inside <span class="dates-time">
        time_span = cells[1].find("span", class_="dates-time")
        time_posted = time_span.get_text(strip=True) if time_span else ""
        date_text = cells[1].get_text(strip=True)
        if time_posted and date_text:
            # date_text includes time_posted concatenated; split it out
            date_text = date_text.replace(time_posted, "").strip()
        if date_text and time_posted:
            time_posted = f"{date_text} {time_posted}"
        elif date_text:
            time_posted = date_text

        # Column 2: Price sensitive — indicated by an <img> with class "pricesens"
        price_sensitive = cells[2].find("img", class_="pricesens") is not None

        # Column 3: Headline with embedded PDF link
        headline, pdf_link = _extract_headline(cells[3])

        announcements.append(
            {
                "ticker": ticker,
                "company_name": "",
                "headline": headline,
                "time_posted": time_posted,
                "price_sensitive": price_sensitive,
                "pdf_link": pdf_link,
            }
        )

    return announcements


def store_announcements(conn: sqlite3.Connection, announcements: list[dict]) -> int:
    """Insert announcements into the database. Returns count of new rows."""
    today = date.today().isoformat()
    before = conn.execute("SELECT COUNT(*) FROM announcements").fetchone()[0]
    for ann in announcements:
        try:
            conn.execute(
                """
                INSERT OR IGNORE INTO announcements
                    (ticker, company_name, headline, time_posted,
                     price_sensitive, pdf_link, market_cap, cap_tier,
                     date_scraped)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    ann["ticker"],
                    ann["company_name"],
                    ann["headline"],
                    ann["time_posted"],
                    int(ann["price_sensitive"]),
                    ann["pdf_link"],
                    ann.get("market_cap"),
                    ann.get("cap_tier", ""),
                    today,
                ),
            )
        except sqlite3.Error:
            log.exception("Failed to insert announcement: %s", ann["ticker"])
    conn.commit()
    after = conn.execute("SELECT COUNT(*) FROM announcements").fetchone()[0]
    return after - before


def run_scrape(limit: int = 0) -> None:
    """Execute a single scrape cycle. Safe to call repeatedly from a scheduler."""
    try:
        html = fetch_page()
    except requests.RequestException:
        log.exception("Failed to fetch announcements page")
        return

    announcements = parse_announcements(html)
    log.info("Parsed %d announcements", len(announcements))

    if not announcements:
        log.warning("No announcements found — the page structure may have changed")
        return

    conn = init_db(DB_PATH)
    try:
        # Resolve company names and market caps
        tickers = {ann["ticker"] for ann in announcements}
        names = resolve_company_names(conn, tickers)
        caps = resolve_market_caps(conn, tickers)
        for ann in announcements:
            ann["company_name"] = names.get(ann["ticker"], "")
            cap_info = caps.get(ann["ticker"], {})
            ann["market_cap"] = cap_info.get("market_cap")
            ann["cap_tier"] = cap_info.get("cap_tier", "")

        new_rows = store_announcements(conn, announcements)
        total = conn.execute("SELECT COUNT(*) FROM announcements").fetchone()[0]
        log.info("Stored %d new announcements (%d total in database)", new_rows, total)

        # Classify headlines and compute signal scores
        from scoring import score_pending
        score_pending(conn)

        # AI analysis for price-sensitive micro/small-cap announcements
        from analyzer import analyze_pending
        if analyze_pending(conn, limit=limit):
            # Re-score rows that now have a sentiment_score
            score_pending(conn)
    finally:
        conn.close()


def main() -> None:
    parser = argparse.ArgumentParser(description="Scrape ASX announcements")
    parser.add_argument(
        "--limit", type=int, default=0,
        help="Max announcements to send for AI analysis (0 = unlimited)",
    )
    args = parser.parse_args()

    setup_logging()
    run_scrape(limit=args.limit)


if __name__ == "__main__":
    main()
