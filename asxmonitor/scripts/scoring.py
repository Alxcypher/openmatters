"""Calculate composite signal scores for ASX announcements."""

import logging
import sqlite3

from classifier import classify_headline

log = logging.getLogger("asx_scraper")

CATEGORY_WEIGHTS: dict[str, float] = {
    "capital_raise": 2.5,
    "earnings": 3.0,
    "insider_trading": 3.0,
    "contract_revenue": 2.5,
    "exploration": 2.0,
    "regulatory_legal": 2.0,
    "corporate_action": 3.0,
    "dividend": 1.5,
    "management_change": 2.0,
    "agm_meeting": 0.5,
    "routine_admin": 0.0,
}

CAP_TIER_BONUS: dict[str, float] = {
    "Micro": 2.0,
    "Small": 1.0,
}

PRICE_SENSITIVE_BONUS = 2.0


def compute_signal_score(
    category: str,
    sentiment_score: int | None,
    price_sensitive: bool,
    cap_tier: str,
) -> float | None:
    """Calculate the composite signal score for an announcement.

    Returns None if sentiment_score is not available (AI analysis pending).

    Formula:
        (category_weight * sentiment_score)
        + price_sensitive_bonus
        + cap_tier_bonus
    """
    if sentiment_score is None:
        return None

    weight = CATEGORY_WEIGHTS.get(category, 0.0)
    score = weight * sentiment_score
    if price_sensitive:
        score += PRICE_SENSITIVE_BONUS
    score += CAP_TIER_BONUS.get(cap_tier, 0.0)
    return round(score, 2)


def score_pending(conn: sqlite3.Connection) -> int:
    """Classify and score all announcements that don't yet have a signal_score.

    Announcements without a sentiment_score (AI analysis not done) get classified
    but their signal_score stays NULL until the AI score is available.

    Returns the number of announcements that received a signal_score.
    """
    rows = conn.execute(
        """
        SELECT id, headline, price_sensitive, cap_tier, sentiment_score
        FROM announcements
        WHERE category IS NULL OR (signal_score IS NULL AND sentiment_score IS NOT NULL)
        """,
    ).fetchall()

    if not rows:
        log.info("No announcements pending classification/scoring")
        return 0

    classified = 0
    scored = 0

    for row_id, headline, price_sensitive, cap_tier, sentiment_score in rows:
        category, confidence = classify_headline(headline)

        signal_score = compute_signal_score(
            category, sentiment_score, bool(price_sensitive), cap_tier
        )

        conn.execute(
            """
            UPDATE announcements
            SET category = ?, category_confidence = ?, signal_score = ?
            WHERE id = ?
            """,
            (category, confidence, signal_score, row_id),
        )
        classified += 1
        if signal_score is not None:
            scored += 1

    conn.commit()
    log.info(
        "Classified %d announcements, scored %d (with sentiment)",
        classified, scored,
    )
    return scored
