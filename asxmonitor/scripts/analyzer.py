"""Use the Anthropic API to score price-sensitive micro/small-cap announcements."""

import json
import logging
import os
import sqlite3

import anthropic

log = logging.getLogger("asx_scraper")

MODEL = "claude-sonnet-4-5-20250929"

SYSTEM_PROMPT = """\
You are a financial analyst specialising in the Australian Securities Exchange (ASX).
Analyse the given announcement headline and company context, then respond with ONLY
a JSON object (no markdown fencing, no commentary) using exactly these keys:

{
  "sentiment_score": <integer from -5 (very negative for shareholders) to +5 (very positive)>,
  "key_figure": <the most important financial figure mentioned (dollar amount, percentage, etc.) as a string, or null if none>,
  "price_impact": <"up", "down", or "neutral" — the likely short-term price direction>,
  "summary": <one-sentence plain-English summary of what this means for shareholders>
}"""

USER_TEMPLATE = """\
Ticker: {ticker}
Company: {company_name}
Market Cap: {market_cap}
Cap Tier: {cap_tier}
Headline: {headline}"""


def _build_prompt(row: dict) -> str:
    mc = row.get("market_cap")
    mc_str = f"${mc:,.0f}" if mc else "Unknown"
    return USER_TEMPLATE.format(
        ticker=row["ticker"],
        company_name=row["company_name"] or "Unknown",
        market_cap=mc_str,
        cap_tier=row["cap_tier"] or "Unknown",
        headline=row["headline"],
    )


def _parse_response(text: str) -> dict:
    """Parse Claude's JSON response, being lenient about markdown fencing."""
    cleaned = text.strip()
    if cleaned.startswith("```"):
        # Strip ```json ... ``` fencing
        lines = cleaned.split("\n")
        lines = [l for l in lines if not l.strip().startswith("```")]
        cleaned = "\n".join(lines)

    data = json.loads(cleaned)

    score = int(data["sentiment_score"])
    score = max(-5, min(5, score))

    impact = data.get("price_impact", "neutral").lower()
    if impact not in ("up", "down", "neutral"):
        impact = "neutral"

    return {
        "sentiment_score": score,
        "key_figure": data.get("key_figure") or None,
        "price_impact": impact,
        "summary": str(data.get("summary", "")),
    }


def analyze_announcement(client: anthropic.Anthropic, row: dict) -> dict:
    """Call Claude to analyse a single announcement.

    Returns a dict with sentiment_score, key_figure, price_impact, summary.
    """
    message = client.messages.create(
        model=MODEL,
        max_tokens=256,
        system=SYSTEM_PROMPT,
        messages=[{"role": "user", "content": _build_prompt(row)}],
    )
    return _parse_response(message.content[0].text)


def analyze_pending(conn: sqlite3.Connection, limit: int = 0) -> int:
    """Analyse unscored price-sensitive micro/small-cap announcements.

    Args:
        limit: Max announcements to analyse (0 = unlimited).

    Returns the number of announcements analysed.
    """
    query = """
        SELECT id, ticker, company_name, headline, market_cap, cap_tier
        FROM announcements
        WHERE price_sensitive = 1
          AND cap_tier IN ('Micro', 'Small')
          AND sentiment_score IS NULL
    """
    if limit > 0:
        query += f" LIMIT {limit}"
    rows = conn.execute(query).fetchall()

    if not rows:
        log.info("No announcements pending AI analysis")
        return 0

    log.info("Analysing %d price-sensitive micro/small-cap announcements ...", len(rows))

    if not os.environ.get("ANTHROPIC_API_KEY"):
        log.warning("ANTHROPIC_API_KEY not set — skipping AI analysis")
        return 0

    client = anthropic.Anthropic()

    analysed = 0
    for row_id, ticker, company_name, headline, market_cap, cap_tier in rows:
        row_dict = {
            "ticker": ticker,
            "company_name": company_name,
            "headline": headline,
            "market_cap": market_cap,
            "cap_tier": cap_tier,
        }
        try:
            result = analyze_announcement(client, row_dict)
            conn.execute(
                """
                UPDATE announcements
                SET sentiment_score = ?,
                    key_figure = ?,
                    price_impact = ?,
                    ai_summary = ?
                WHERE id = ?
                """,
                (
                    result["sentiment_score"],
                    result["key_figure"],
                    result["price_impact"],
                    result["summary"],
                    row_id,
                ),
            )
            analysed += 1
            log.info(
                "  %s | score=%+d | impact=%-7s | %s",
                ticker,
                result["sentiment_score"],
                result["price_impact"],
                headline[:60],
            )
        except (json.JSONDecodeError, KeyError, ValueError):
            log.exception("Failed to parse AI response for %s: %s", ticker, headline)
        except anthropic.APIError:
            log.exception("Anthropic API error for %s: %s", ticker, headline)

    conn.commit()
    log.info("AI analysis complete: %d / %d announcements scored", analysed, len(rows))
    return analysed
