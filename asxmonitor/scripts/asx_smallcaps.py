"""Download all ASX-listed companies, filter by market cap, and export to CSV."""

import csv
import io
import logging
import sys
import time
from pathlib import Path

import requests
import yfinance as yf

OUTPUT_DIR = Path(__file__).resolve().parent.parent / "output"
ASX_LIST_URL = "https://www.asx.com.au/asx/research/ASXListedCompanies.csv"
BATCH_SIZE = 20
MIN_MCAP = 10_000_000       # $10M AUD
MAX_MCAP = 500_000_000      # $500M AUD

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(message)s",
)
log = logging.getLogger(__name__)


def fetch_asx_tickers() -> list[dict]:
    """Download the official ASX listed companies CSV.

    Returns a list of {"ticker": ..., "company_name": ..., "gics": ...}.
    """
    log.info("Downloading ASX listed companies from %s", ASX_LIST_URL)
    resp = requests.get(
        ASX_LIST_URL,
        headers={"User-Agent": "Mozilla/5.0"},
        timeout=30,
    )
    resp.raise_for_status()

    lines = resp.text.strip().split("\n")
    # CSV starts at line 2 (line 0 = title, line 1 = blank, line 2 = header)
    reader = csv.DictReader(lines[2:])
    companies = []
    for row in reader:
        ticker = row.get("ASX code", "").strip()
        if ticker:
            companies.append({
                "ticker": ticker,
                "company_name": row.get("Company name", "").strip(),
                "gics": row.get("GICS industry group", "").strip(),
            })

    log.info("Found %d ASX-listed companies", len(companies))
    return companies


def fetch_market_data(tickers: list[str]) -> dict[str, dict]:
    """Fetch market cap, sector, industry, and volume for tickers via yfinance.

    Returns {ticker: {market_cap, sector, industry, avg_daily_volume}}.
    """
    results: dict[str, dict] = {}
    total = len(tickers)

    for batch_start in range(0, total, BATCH_SIZE):
        batch = tickers[batch_start : batch_start + BATCH_SIZE]
        symbols = " ".join(f"{t}.AX" for t in batch)

        try:
            tickers_obj = yf.Tickers(symbols)
            for sym, tk in tickers_obj.tickers.items():
                asx_ticker = sym.replace(".AX", "")
                try:
                    info = tk.info
                    results[asx_ticker] = {
                        "market_cap": info.get("marketCap"),
                        "sector": info.get("sector", ""),
                        "industry": info.get("industry", ""),
                        "avg_daily_volume": info.get("averageVolume"),
                    }
                except Exception:
                    pass
        except Exception:
            log.warning("Batch failed for tickers starting at %s", batch[0])

        done = min(batch_start + BATCH_SIZE, total)
        if done % 100 < BATCH_SIZE or done == total:
            log.info("  Fetched %d / %d tickers (%.0f%%)", done, total, done / total * 100)

    return results


def main() -> None:
    companies = fetch_asx_tickers()
    all_tickers = [c["ticker"] for c in companies]
    name_lookup = {c["ticker"]: c["company_name"] for c in companies}

    log.info("Fetching market data for %d tickers ...", len(all_tickers))
    market_data = fetch_market_data(all_tickers)

    # Filter by market cap range
    filtered = []
    for ticker in all_tickers:
        data = market_data.get(ticker)
        if not data or data["market_cap"] is None:
            continue
        mc = data["market_cap"]
        if MIN_MCAP <= mc <= MAX_MCAP:
            filtered.append({
                "ticker": ticker,
                "company_name": name_lookup.get(ticker, ""),
                "market_cap": mc,
                "sector": data["sector"],
                "industry": data["industry"],
                "average_daily_volume": data["avg_daily_volume"] or 0,
            })

    # Sort by market cap descending
    filtered.sort(key=lambda r: r["market_cap"], reverse=True)

    log.info(
        "Filtered to %d companies with market cap between $%dM and $%dM",
        len(filtered), MIN_MCAP // 1_000_000, MAX_MCAP // 1_000_000,
    )

    # Write CSV
    OUTPUT_DIR.mkdir(parents=True, exist_ok=True)
    out_path = OUTPUT_DIR / "asx_smallcaps.csv"
    fieldnames = [
        "ticker", "company_name", "market_cap", "sector",
        "industry", "average_daily_volume",
    ]
    with open(out_path, "w", newline="", encoding="utf-8") as f:
        writer = csv.DictWriter(f, fieldnames=fieldnames)
        writer.writeheader()
        writer.writerows(filtered)

    log.info("Exported to %s", out_path)

    # Print summary
    if filtered:
        top = filtered[0]
        bottom = filtered[-1]
        log.info(
            "Range: %s ($%dM) ... %s ($%dM)",
            top["ticker"], top["market_cap"] // 1_000_000,
            bottom["ticker"], bottom["market_cap"] // 1_000_000,
        )


if __name__ == "__main__":
    main()
