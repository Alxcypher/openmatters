"""Classify ASX announcement headlines into categories via keyword matching."""

import re

CATEGORY_KEYWORDS: dict[str, list[str]] = {
    "capital_raise": [
        "placement",
        "capital raise",
        "capital raising",
        "share purchase plan",
        "entitlement offer",
        "entitlement issue",
        "rights issue",
        "prospectus",
        "share offer",
        "equity raising",
        "new shares",
        "issue of shares",
        "share placement",
        "convertible note",
        "raising capital",
        "fundraising",
        "subscription",
        "cleansing notice",
        "application for quotation of securities",
        "proposed issue",
    ],
    "earnings": [
        "half year",
        "full year",
        "quarterly report",
        "profit",
        "earnings",
        "revenue",
        "financial results",
        "annual report",
        "income statement",
        "cash flow",
        "ebitda",
        "net loss",
        "net income",
        "preliminary final report",
        "4d",
        "4e",
        "appendix 4d",
        "appendix 4e",
        "earnings guidance",
        "trading update",
    ],
    "insider_trading": [
        "director interest",
        "director's interest",
        "change of director",
        "appendix 3y",
        "appendix 3x",
        "appendix 3z",
        "initial director",
        "final director",
        "ceasing to be a director",
        "substantial holder",
        "substantial holding",
        "change in substantial",
        "becoming a substantial",
        "ceasing to be a substantial",
        "beneficial ownership",
        "insider",
        "share trading policy",
        "on-market buy-back",
        "securities trading",
        "director share",
    ],
    "contract_revenue": [
        "contract",
        "agreement",
        "partnership",
        "joint venture",
        "memorandum of understanding",
        "letter of intent",
        "binding agreement",
        "supply agreement",
        "offtake",
        "purchase order",
        "strategic alliance",
        "mandate",
        "engagement",
        "awarded",
        "new order",
        "sales agreement",
        "distribution agreement",
        "licence agreement",
        "license agreement",
        "collaboration",
    ],
    "exploration": [
        "drilling",
        "drill",
        "exploration",
        "assay",
        "mineralisation",
        "mineralization",
        "resource estimate",
        "ore reserve",
        "feasibility",
        "geophysical",
        "geological",
        "maiden resource",
        "discovery",
        "intercept",
        "gold grade",
        "high grade",
        "survey results",
        "tenement",
        "jorc",
        "scoping study",
    ],
    "regulatory_legal": [
        "regulatory",
        "compliance",
        "litigation",
        "legal proceedings",
        "court",
        "class action",
        "penalty",
        "enforcement",
        "writ",
        "injunction",
        "tribunal",
        "settlement",
        "consent order",
        "regulatory approval",
        "licence granted",
        "license granted",
        "patent",
        "infringement",
        "dispute",
        "sanction",
    ],
    "corporate_action": [
        "merger",
        "acquisition",
        "takeover",
        "scheme of arrangement",
        "demerger",
        "spin-off",
        "restructure",
        "divestment",
        "disposal",
        "consolidation",
        "reverse takeover",
        "buyback",
        "buy-back",
        "delisting",
        "relisting",
        "name change",
        "asset sale",
        "wind up",
        "recapitalisation",
        "bidder's statement",
    ],
    "dividend": [
        "dividend",
        "distribution",
        "dividend reinvestment",
        "interim dividend",
        "final dividend",
        "special dividend",
        "franked dividend",
        "unfranked",
        "record date",
        "payment date",
        "ex-dividend",
        "dividend/distribution",
        "payout",
        "dividend declared",
        "dps",
        "cents per share",
        "distribution reinvestment",
        "capital return",
        "yield",
        "franking",
    ],
    "management_change": [
        "appointment",
        "resignation",
        "ceo",
        "chief executive",
        "managing director",
        "board change",
        "director appointment",
        "director resignation",
        "company secretary",
        "cfo",
        "chief financial",
        "chief operating",
        "non-executive director",
        "executive director",
        "succession",
        "termination",
        "new appointment",
        "change of auditor",
        "leadership",
        "key management",
    ],
    "agm_meeting": [
        "annual general meeting",
        "agm",
        "extraordinary general meeting",
        "egm",
        "general meeting",
        "notice of meeting",
        "proxy form",
        "meeting results",
        "results of meeting",
        "resolution",
        "shareholder meeting",
        "meeting notice",
        "voting",
        "ballot",
        "quorum",
        "poll results",
        "chair's address",
        "chairman's address",
        "meeting presentation",
        "virtual meeting",
    ],
    "routine_admin": [
        "appendix 2a",
        "appendix 3b",
        "daily share buy-back",
        "change of address",
        "listing rule",
        "asx announcement",
        "section 708a",
        "section 708",
        "s708",
        "waiver",
        "aware letter",
        "price query",
        "volume query",
        "trading halt",
        "voluntary suspension",
        "suspension from quotation",
        "reinstatement",
        "market update",
        "response to asx",
        "confirmation of compliance",
    ],
}

# Pre-compile patterns: each keyword becomes a regex that matches as a whole
# phrase (word boundaries on both sides), case-insensitive.
_COMPILED: dict[str, list[re.Pattern]] = {}
for _cat, _keywords in CATEGORY_KEYWORDS.items():
    _COMPILED[_cat] = [
        re.compile(rf"\b{re.escape(kw)}\b", re.IGNORECASE) for kw in _keywords
    ]


def classify_headline(headline: str) -> tuple[str, float]:
    """Classify an ASX announcement headline.

    Returns (category, confidence) where confidence is 0.0–1.0.
    Falls back to ("routine_admin", confidence) when no strong match is found.
    """
    if not headline or not headline.strip():
        return "routine_admin", 0.0

    scores: dict[str, float] = {}

    for category, patterns in _COMPILED.items():
        hits = sum(1 for p in patterns if p.search(headline))
        if hits:
            # Base score: proportion of keywords that matched
            base = hits / len(patterns)
            # Boost: more distinct keyword hits = higher confidence
            boost = min(hits / 3, 1.0)
            scores[category] = (base + boost) / 2

    if not scores:
        return "routine_admin", 0.0

    best_cat = max(scores, key=scores.__getitem__)
    best_score = round(min(scores[best_cat], 1.0), 4)

    # If the top two categories are very close, lower confidence slightly
    sorted_scores = sorted(scores.values(), reverse=True)
    if len(sorted_scores) > 1 and sorted_scores[0] - sorted_scores[1] < 0.05:
        best_score = round(best_score * 0.85, 4)

    return best_cat, best_score
