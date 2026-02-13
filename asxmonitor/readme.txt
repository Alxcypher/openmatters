ASX Monitor
===========

A tool that scrapes daily ASX (Australian Securities Exchange) announcements,
classifies them by category, scores them using AI, and generates an HTML
summary report. Designed to surface high-signal announcements for micro-cap
and small-cap stocks.


How It Works
------------

1. SCRAPE    - Fetches today's announcements from the ASX website, resolves
               company names and market caps (via ASX API and yfinance), and
               stores everything in a local SQLite database.

2. CLASSIFY  - Each headline is categorised using keyword matching into one of
               11 categories: capital raise, earnings, insider trading,
               contract/revenue, exploration, regulatory/legal, corporate
               action, dividend, management change, AGM/meeting, or routine
               admin.

3. SCORE     - Price-sensitive micro-cap and small-cap announcements are sent
               to the Anthropic API (Claude) for sentiment analysis. A
               composite signal score is computed from the AI sentiment,
               category weight, cap tier, and price sensitivity.

4. REPORT    - An HTML report is generated with a dark-themed dashboard
               showing top-scored announcements, category breakdowns,
               price-sensitive micro/small-cap listings, and insider trading
               cluster alerts.


Project Structure
-----------------

scripts/
  scrape_asx.py      Main scraper - fetches, parses, and stores announcements
  classifier.py      Keyword-based headline classification
  analyzer.py        AI analysis via Anthropic API (Claude Sonnet)
  scoring.py         Composite signal score calculation
  report.py          HTML report generator
  scheduler.py       Runs the scraper every 30 min during AEST market hours
  asx_smallcaps.py   Standalone utility to export ASX small-caps to CSV

data/
  announcements.db   SQLite database (auto-created on first run)

output/
  daily_summary_YYYY-MM-DD.html   Generated reports
  asx_smallcaps.csv               Small-cap export (from asx_smallcaps.py)


Requirements
------------

Python 3.10+

Python packages:
  - requests
  - beautifulsoup4
  - yfinance
  - anthropic
  - schedule

Install with:
  pip install requests beautifulsoup4 yfinance anthropic schedule


Configuration
-------------

ANTHROPIC_API_KEY   Set this environment variable to enable AI sentiment
                    analysis. Without it, the scraper still runs but skips
                    the AI scoring step.


Usage
-----

Run a single scrape:
  python scripts/scrape_asx.py

Run a single scrape with limited AI analysis (e.g. max 5):
  python scripts/scrape_asx.py --limit 5

Start the scheduler (scrapes every 30 min on weekdays, 07:30-19:30 AEST):
  python scripts/scheduler.py

Generate the daily HTML report:
  python scripts/report.py

Export ASX small-caps ($10M-$500M market cap) to CSV:
  python scripts/asx_smallcaps.py


Signal Score Formula
--------------------

  signal_score = (category_weight * sentiment_score)
                 + price_sensitive_bonus (+2)
                 + cap_tier_bonus (Micro: +2, Small: +1)

Category weights:
  Earnings / Insider Trading / Corporate Action  3.0
  Capital Raise / Contract Revenue               2.5
  Exploration / Regulatory / Management          2.0
  Dividend                                       1.5
  AGM / Meeting                                  0.5
  Routine Admin                                  0.0

Sentiment scores range from -5 (very negative) to +5 (very positive) and
are assigned by the AI analyzer.


Market Cap Tiers
----------------

  Micro    < $300M
  Small    $300M - $2B
  Mid      $2B - $10B
  Large    > $10B


Notes
-----

- The scheduler must be started manually; there is no cron job or service
  configured by default. To run it persistently, set it up as a Windows
  scheduled task or wrap it in a service manager.

- Market cap data is cached daily in the SQLite database and refreshed
  each trading day.

- Announcement deduplication is based on (ticker, headline, time, date).
