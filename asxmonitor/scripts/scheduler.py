"""Run the ASX scraper every 30 minutes on weekdays during AEST market hours."""

import time
from datetime import datetime
from zoneinfo import ZoneInfo

import schedule

from scrape_asx import log, run_scrape, setup_logging

AEST = ZoneInfo("Australia/Sydney")
START_HOUR, START_MIN = 7, 30   # 07:30 AEST
END_HOUR, END_MIN = 19, 30      # 19:30 AEST


def is_aest_weekday_market_hours() -> bool:
    """Return True if current AEST time is a weekday between 07:30 and 19:30."""
    now = datetime.now(AEST)
    if now.weekday() >= 5:  # Saturday=5, Sunday=6
        return False
    start = now.replace(hour=START_HOUR, minute=START_MIN, second=0, microsecond=0)
    end = now.replace(hour=END_HOUR, minute=END_MIN, second=0, microsecond=0)
    return start <= now <= end


def scheduled_scrape() -> None:
    """Run a scrape if within AEST weekday market hours, otherwise skip."""
    if not is_aest_weekday_market_hours():
        now = datetime.now(AEST).strftime("%A %H:%M AEST")
        log.info("Skipping — outside market hours (%s)", now)
        return
    log.info("--- Scheduled scrape starting ---")
    try:
        run_scrape()
    except Exception:
        log.exception("Scrape failed with unexpected error")
    log.info("--- Scheduled scrape complete ---")


def main() -> None:
    setup_logging()
    log.info("ASX scraper scheduler started (every 30 min, weekdays 07:30–19:30 AEST)")

    schedule.every(30).minutes.do(scheduled_scrape)

    # Run immediately on startup
    scheduled_scrape()

    while True:
        schedule.run_pending()
        time.sleep(30)


if __name__ == "__main__":
    main()
