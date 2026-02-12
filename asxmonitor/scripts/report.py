"""Generate a daily HTML summary report of ASX announcements."""

import logging
import sqlite3
import sys
from datetime import date, datetime, timedelta
from html import escape
from pathlib import Path

log = logging.getLogger("asx_scraper")

DB_PATH = Path(__file__).resolve().parent.parent / "data" / "announcements.db"
OUTPUT_DIR = Path(__file__).resolve().parent.parent / "output"

CATEGORY_LABELS = {
    "capital_raise": "Capital Raise",
    "earnings": "Earnings",
    "insider_trading": "Insider Trading",
    "contract_revenue": "Contract / Revenue",
    "exploration": "Exploration",
    "regulatory_legal": "Regulatory / Legal",
    "corporate_action": "Corporate Action",
    "dividend": "Dividend",
    "management_change": "Management Change",
    "agm_meeting": "AGM / Meeting",
    "routine_admin": "Routine Admin",
}

IMPACT_COLOURS = {"up": "#22c55e", "down": "#ef4444", "neutral": "#94a3b8"}


def _esc(val: str | None) -> str:
    return escape(str(val)) if val else ""


def _fmt_mcap(val: int | None) -> str:
    if val is None:
        return ""
    if val >= 1_000_000_000:
        return f"${val / 1_000_000_000:.1f}B"
    if val >= 1_000_000:
        return f"${val / 1_000_000:.0f}M"
    return f"${val:,.0f}"


def _score_badge(score: float | None) -> str:
    if score is None:
        return '<span class="badge neutral">--</span>'
    colour = "positive" if score > 0 else "negative" if score < 0 else "neutral"
    return f'<span class="badge {colour}">{score:+.1f}</span>'


def _impact_dot(impact: str | None) -> str:
    if not impact:
        return ""
    col = IMPACT_COLOURS.get(impact, "#94a3b8")
    label = impact.capitalize()
    return f'<span style="color:{col}; font-weight:600">{label}</span>'


def _announcement_row(r: dict) -> str:
    pdf = f'<a href="{_esc(r["pdf_link"])}" target="_blank">PDF</a>' if r["pdf_link"] else ""
    ps = "Yes" if r["price_sensitive"] else ""
    return f"""<tr>
        <td>{_esc(r["time_posted"])}</td>
        <td><strong>{_esc(r["ticker"])}</strong></td>
        <td>{_esc(r["company_name"])}</td>
        <td>{_esc(r["headline"])}</td>
        <td>{_esc(CATEGORY_LABELS.get(r["category"] or "", r["category"] or ""))}</td>
        <td class="center">{_score_badge(r["signal_score"])}</td>
        <td class="center">{_impact_dot(r["price_impact"])}</td>
        <td class="center">{ps}</td>
        <td>{_esc(r["cap_tier"])}</td>
        <td>{_fmt_mcap(r["market_cap"])}</td>
        <td>{_esc(r["ai_summary"] or "")}</td>
        <td class="center">{pdf}</td>
    </tr>"""


def _table_header() -> str:
    return """<tr>
        <th>Time</th><th>Ticker</th><th>Company</th><th>Headline</th>
        <th>Category</th><th>Score</th><th>Impact</th><th>P.Sens</th>
        <th>Tier</th><th>Mkt Cap</th><th>AI Summary</th><th>PDF</th>
    </tr>"""


def _row_to_dict(row: tuple, columns: list[str]) -> dict:
    return dict(zip(columns, row))


QUERY_COLUMNS = [
    "id", "ticker", "company_name", "headline", "time_posted",
    "price_sensitive", "pdf_link", "market_cap", "cap_tier",
    "sentiment_score", "key_figure", "price_impact", "ai_summary",
    "category", "category_confidence", "signal_score", "date_scraped",
]

QUERY_SELECT = ", ".join(QUERY_COLUMNS)


def generate_report(report_date: date | None = None) -> Path:
    """Generate the daily summary HTML report.

    Returns the path to the generated file.
    """
    today = report_date or date.today()
    today_str = today.isoformat()
    five_days_ago = (today - timedelta(days=5)).isoformat()

    conn = sqlite3.connect(DB_PATH)

    # --- Data queries ---

    # Top 10 scored announcements today
    top_scored = [
        _row_to_dict(r, QUERY_COLUMNS)
        for r in conn.execute(
            f"SELECT {QUERY_SELECT} FROM announcements "
            "WHERE date_scraped = ? AND signal_score IS NOT NULL "
            "ORDER BY signal_score DESC LIMIT 10",
            (today_str,),
        ).fetchall()
    ]

    # Category counts for today
    category_counts = conn.execute(
        "SELECT category, COUNT(*) FROM announcements "
        "WHERE date_scraped = ? GROUP BY category ORDER BY COUNT(*) DESC",
        (today_str,),
    ).fetchall()

    total_today = sum(c for _, c in category_counts)

    # All price-sensitive micro/small-cap today
    ps_micro_small = [
        _row_to_dict(r, QUERY_COLUMNS)
        for r in conn.execute(
            f"SELECT {QUERY_SELECT} FROM announcements "
            "WHERE date_scraped = ? AND price_sensitive = 1 "
            "AND cap_tier IN ('Micro', 'Small') "
            "ORDER BY signal_score DESC",
            (today_str,),
        ).fetchall()
    ]

    # Insider trading cluster alerts: 2+ notices in last 5 days
    cluster_alerts = conn.execute(
        "SELECT ticker, company_name, COUNT(*) as cnt, "
        "GROUP_CONCAT(headline, ' || ') as headlines "
        "FROM announcements "
        "WHERE category = 'insider_trading' "
        "AND date_scraped >= ? AND date_scraped <= ? "
        "GROUP BY ticker HAVING cnt >= 2 "
        "ORDER BY cnt DESC",
        (five_days_ago, today_str),
    ).fetchall()

    # Per-cluster detail rows
    cluster_details: dict[str, list[dict]] = {}
    for ticker, _, _, _ in cluster_alerts:
        rows = [
            _row_to_dict(r, QUERY_COLUMNS)
            for r in conn.execute(
                f"SELECT {QUERY_SELECT} FROM announcements "
                "WHERE ticker = ? AND category = 'insider_trading' "
                "AND date_scraped >= ? AND date_scraped <= ? "
                "ORDER BY time_posted DESC",
                (ticker, five_days_ago, today_str),
            ).fetchall()
        ]
        cluster_details[ticker] = rows

    # All announcements today grouped by category
    all_by_category: dict[str, list[dict]] = {}
    for cat, _ in category_counts:
        rows = [
            _row_to_dict(r, QUERY_COLUMNS)
            for r in conn.execute(
                f"SELECT {QUERY_SELECT} FROM announcements "
                "WHERE date_scraped = ? AND category = ? "
                "ORDER BY signal_score DESC",
                (today_str, cat),
            ).fetchall()
        ]
        all_by_category[cat or "routine_admin"] = rows

    conn.close()

    # --- Build HTML ---

    generated_at = datetime.now().strftime("%Y-%m-%d %H:%M:%S")

    sections: list[str] = []

    # Summary stats
    sections.append(f"""
    <div class="stats-bar">
        <div class="stat"><span class="stat-num">{total_today}</span> announcements</div>
        <div class="stat"><span class="stat-num">{len(ps_micro_small)}</span> price-sensitive micro/small</div>
        <div class="stat"><span class="stat-num">{len(top_scored)}</span> scored by AI</div>
        <div class="stat"><span class="stat-num">{len(cluster_alerts)}</span> insider trading clusters</div>
    </div>""")

    # Section 1: Top 10 scored
    sections.append('<h2>Top 10 Highest-Scored Announcements</h2>')
    if top_scored:
        sections.append(f'<table>{_table_header()}')
        for r in top_scored:
            sections.append(_announcement_row(r))
        sections.append("</table>")
    else:
        sections.append('<p class="empty">No scored announcements today. Run with ANTHROPIC_API_KEY set to enable AI scoring.</p>')

    # Section 2: Category breakdown
    sections.append('<h2>Announcements by Category</h2>')
    sections.append('<table class="counts"><tr><th>Category</th><th>Count</th><th>% of Total</th></tr>')
    for cat, count in category_counts:
        label = CATEGORY_LABELS.get(cat or "", cat or "Unknown")
        pct = (count / total_today * 100) if total_today else 0
        bar_width = int(pct * 2)
        sections.append(
            f'<tr><td>{_esc(label)}</td><td class="center">{count}</td>'
            f'<td><div class="bar" style="width:{bar_width}px"></div> {pct:.1f}%</td></tr>'
        )
    sections.append("</table>")

    # Grouped detail tables
    for cat, rows in all_by_category.items():
        label = CATEGORY_LABELS.get(cat, cat)
        sections.append(f'<details><summary>{_esc(label)} ({len(rows)})</summary>')
        sections.append(f'<table>{_table_header()}')
        for r in rows:
            sections.append(_announcement_row(r))
        sections.append("</table></details>")

    # Section 3: Price-sensitive micro/small-cap
    sections.append('<h2>Price-Sensitive Micro &amp; Small Cap</h2>')
    if ps_micro_small:
        sections.append(f'<table>{_table_header()}')
        for r in ps_micro_small:
            sections.append(_announcement_row(r))
        sections.append("</table>")
    else:
        sections.append('<p class="empty">None today.</p>')

    # Section 4: Insider trading cluster alerts
    sections.append('<h2>Insider Trading Cluster Alerts <span class="subtitle">(2+ notices in 5 days)</span></h2>')
    if cluster_alerts:
        for ticker, company_name, cnt, _ in cluster_alerts:
            sections.append(
                f'<div class="alert">'
                f'<strong>{_esc(ticker)}</strong> &mdash; {_esc(company_name)} '
                f'&mdash; <span class="alert-count">{cnt} notices</span>'
                f'</div>'
            )
            detail_rows = cluster_details.get(ticker, [])
            if detail_rows:
                sections.append(f'<table>{_table_header()}')
                for r in detail_rows:
                    sections.append(_announcement_row(r))
                sections.append("</table>")
    else:
        sections.append('<p class="empty">No insider trading clusters detected in the past 5 days.</p>')

    body = "\n".join(sections)

    html = f"""<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>ASX Daily Summary &mdash; {today_str}</title>
<style>
    :root {{ --bg: #0f172a; --card: #1e293b; --border: #334155; --text: #e2e8f0;
             --muted: #94a3b8; --accent: #38bdf8; --green: #22c55e; --red: #ef4444; }}
    * {{ margin: 0; padding: 0; box-sizing: border-box; }}
    body {{ font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
           background: var(--bg); color: var(--text); padding: 2rem; line-height: 1.5; }}
    h1 {{ color: var(--accent); margin-bottom: 0.25rem; }}
    .generated {{ color: var(--muted); font-size: 0.85rem; margin-bottom: 1.5rem; }}
    h2 {{ color: var(--text); margin: 2rem 0 0.75rem; border-bottom: 1px solid var(--border);
          padding-bottom: 0.5rem; }}
    .subtitle {{ color: var(--muted); font-size: 0.85rem; font-weight: normal; }}
    .stats-bar {{ display: flex; gap: 1.5rem; flex-wrap: wrap; margin-bottom: 1rem; }}
    .stat {{ background: var(--card); padding: 0.75rem 1.25rem; border-radius: 8px;
             border: 1px solid var(--border); }}
    .stat-num {{ color: var(--accent); font-weight: 700; font-size: 1.3rem; margin-right: 0.4rem; }}
    table {{ width: 100%; border-collapse: collapse; margin-bottom: 1rem; font-size: 0.85rem; }}
    th, td {{ padding: 0.5rem 0.6rem; border-bottom: 1px solid var(--border); text-align: left;
              vertical-align: top; }}
    th {{ background: var(--card); color: var(--muted); font-weight: 600;
          position: sticky; top: 0; }}
    tr:hover {{ background: rgba(56, 189, 248, 0.05); }}
    .center {{ text-align: center; }}
    .badge {{ padding: 2px 8px; border-radius: 4px; font-weight: 600; font-size: 0.8rem; }}
    .badge.positive {{ background: rgba(34,197,94,0.15); color: var(--green); }}
    .badge.negative {{ background: rgba(239,68,68,0.15); color: var(--red); }}
    .badge.neutral {{ background: rgba(148,163,184,0.1); color: var(--muted); }}
    .bar {{ height: 14px; background: var(--accent); border-radius: 3px; display: inline-block;
            vertical-align: middle; margin-right: 0.5rem; }}
    table.counts td {{ padding: 0.4rem 0.6rem; }}
    a {{ color: var(--accent); text-decoration: none; }}
    a:hover {{ text-decoration: underline; }}
    details {{ margin-bottom: 0.5rem; }}
    summary {{ cursor: pointer; padding: 0.5rem; background: var(--card); border-radius: 6px;
               border: 1px solid var(--border); font-weight: 600; }}
    summary:hover {{ background: #253348; }}
    .alert {{ background: rgba(239,68,68,0.1); border: 1px solid rgba(239,68,68,0.3);
              border-radius: 6px; padding: 0.6rem 1rem; margin-bottom: 0.5rem; }}
    .alert-count {{ color: var(--red); font-weight: 700; }}
    .empty {{ color: var(--muted); font-style: italic; }}
</style>
</head>
<body>
<h1>ASX Daily Summary</h1>
<p class="generated">{today_str} &mdash; Generated at {generated_at}</p>
{body}
</body>
</html>"""

    OUTPUT_DIR.mkdir(parents=True, exist_ok=True)
    out_path = OUTPUT_DIR / f"daily_summary_{today_str}.html"
    out_path.write_text(html, encoding="utf-8")
    log.info("Report saved to %s", out_path)
    return out_path


def main() -> None:
    from scrape_asx import setup_logging
    setup_logging()
    path = generate_report()
    print(f"Report: {path}")


if __name__ == "__main__":
    main()
