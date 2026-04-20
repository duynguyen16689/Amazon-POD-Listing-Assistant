"""
Keyword Scorer — Desktop port of web app's Scorer + Relevance modules
Spec references: §12 (relevance), §14 (scoring), §15 (role), §16 (mode), §19 (niche)
"""
from __future__ import annotations
import re


# ─────────────────────────────────────────────────────────────────────────────
#  §12.1  Product-type keyword dictionaries  (ported from relevance.js)
# ─────────────────────────────────────────────────────────────────────────────
PRODUCT_KEYWORDS: dict[str, dict[str, list[str]]] = {
    "mug": {
        "strong":    ["mug", "coffee mug", "coffee cup", "tea mug", "tea cup",
                      "ceramic mug", "ceramic cup", "drinkware", "coffee lover"],
        "related":   ["tumbler", "travel mug", "cup", "glass", "beer mug", "insulated cup"],
        "competing": ["poster", "wall art", "print", "canvas", "art print",
                      "shirt", "t-shirt", "tshirt", "tee",
                      "sticker", "decal", "vinyl",
                      "blanket", "throw",
                      "pillow", "cushion", "hat", "cap", "beanie", "socks",
                      "ornament", "keychain", "tote", "phone case",
                      "slippers", "water bottle", "bottle"],
    },
    "shirt": {
        "strong":    ["shirt", "t shirt", "tee", "tshirt", "t-shirt", "graphic tee",
                      "apparel", "outfit", "gift shirt", "unisex tee"],
        "related":   ["top", "blouse", "sweatshirt", "hoodie", "tank", "polo", "crewneck"],
        "competing": ["mug", "coffee mug", "coffee cup", "drinkware", "ceramic",
                      "poster", "wall art", "print", "decor", "canvas", "art print",
                      "blanket", "throw blanket", "fleece", "throw",
                      "pillow", "hat", "socks", "keychain", "phone case"],
    },
    "poster": {
        "strong":    ["poster", "wall art", "print", "decor", "room decor", "office decor",
                      "framed print", "art print", "wall print", "typography print"],
        "related":   ["canvas", "motivational poster", "illustration", "wall decor", "home decor"],
        "competing": ["mug", "coffee mug", "coffee cup", "drinkware",
                      "shirt", "t-shirt", "tshirt", "apparel", "tee",
                      "blanket", "throw blanket", "fleece",
                      "tumbler", "bottle", "kitchenware", "cup"],
    },
    "blanket": {
        "strong":    ["blanket", "throw blanket", "fleece blanket", "cozy blanket",
                      "personalized blanket", "gift blanket", "sherpa blanket"],
        "related":   ["throw", "soft blanket", "warm blanket", "comfort blanket", "woven blanket"],
        "competing": ["mug", "coffee mug", "coffee cup", "drinkware",
                      "shirt", "t-shirt", "tshirt", "apparel", "tee",
                      "poster", "wall art", "print", "decor", "canvas",
                      "tumbler", "bottle", "pillow", "bedding"],
    },
}

# §15.5  Brand terms → hard reject
BRAND_TERMS = [
    "yeti", "stanley", "hydroflask", "contigo", "starbucks",
    "nike", "adidas", "disney", "marvel", "dc comics",
    "nfl", "nba", "mlb", "nhl", "coca cola", "pepsi",
]

# Too broad / not actionable
TOO_BROAD = {
    "item", "items", "product", "products", "thing", "things",
    "stuff", "buy", "shop", "amazon", "prime", "deal", "sale",
}

# §16.1  JobTitle mode boosts / penalties
JOB_BOOST = [
    "boss", "manager", "director", "supervisor", "coordinator", "specialist",
    "analyst", "engineer", "developer", "accountant", "teacher", "professor",
    "nurse", "doctor", "physician", "pharmacist", "therapist", "counselor",
    "social worker", "police", "officer", "firefighter", "paramedic", "emt",
    "soldier", "veteran", "military", "lawyer", "attorney", "paralegal",
    "judge", "chef", "baker", "barista", "artist", "designer",
    "photographer", "writer", "journalist", "intern", "receptionist",
    "secretary", "assistant", "scientist", "researcher",
    "coworker", "colleague", "employee", "team", "staff", "crew",
    "office", "workplace", "cubicle", "desk", "9 to 5", "meeting",
    "retirement", "retired", "career", "profession", "professional",
    "job title", "occupation", "worlds best", "best ever",
    "work humor", "office humor",
]
JOB_PENALTY = ["personalized", "custom name", "initial", "monogram",
                "grandma", "grandpa", "nana", "papa", "granny", "granddad"]

# §16.2  Name mode boosts / penalties
NAME_BOOST = [
    "personalized", "custom", "initial", "monogram", "customized",
    "with name", "add name", "custom name",
    "mom", "dad", "mother", "father", "parent", "parents",
    "daughter", "son", "sister", "brother", "sibling",
    "grandma", "grandpa", "grandmother", "grandfather",
    "nana", "papa", "granny", "granddad", "grandparent",
    "aunt", "uncle", "niece", "nephew", "cousin",
    "wife", "husband", "spouse", "partner",
    "friend", "best friend", "bestie", "bff",
    "bride", "groom", "bridesmaid", "groomsman", "wedding",
    "baby", "newborn", "family", "loved one",
    "gift for her", "gift for him", "gift for",
]
NAME_PENALTY = ["coworker", "colleague", "office humor", "work humor",
                "9 to 5", "employee", "workplace"]

# §14.2c  Intent patterns + weights
INTENT_PATTERNS: dict[str, tuple[list[str], float]] = {
    "product_query":         (["mug", "coffee mug", "coffee cup", "tea mug", "cup"], 0.30),
    "role_query":            (["boss", "manager", "nurse", "teacher", "doctor", "engineer",
                               "lawyer", "chef", "barista", "firefighter", "officer", "police",
                               "therapist", "accountant", "analyst", "developer", "designer",
                               "director", "supervisor", "coordinator", "specialist", "assistant",
                               "retired", "veteran", "soldier", "professor", "pharmacist"], 0.25),
    "personalization_query": (["personalized", "custom", "initial", "monogram", "name",
                               "custom name", "with name", "customized"], 0.25),
    "audience_query":        (["for men", "for women", "for him", "for her",
                               "for dad", "for mom", "for boss", "for nurse", "for teacher",
                               "for friend", "for coworker", "for wife", "for husband",
                               "for sister", "for brother", "for grandma", "for grandpa"], 0.20),
    "gift_query":            (["gift", "gifts", "present", "idea", "ideas",
                               "christmas gift", "birthday gift", "mothers day", "fathers day",
                               "baby shower", "graduation", "retirement", "wedding"], 0.15),
    "style_query":           (["funny", "humor", "humorous", "sarcastic", "witty", "cute",
                               "novelty", "unique", "appreciation", "thank you", "best ever",
                               "worlds best", "proud", "pride", "motivational",
                               "birthday", "christmas", "holiday", "graduation", "anniversary"], 0.10),
}

# Column name aliases — maps internal field → possible sheet column names
_COL_ALIASES: dict[str, list[str]] = {
    "search_term":     ["search_term", "keyword", "term", "search term",
                        "từ khóa", "niche", "name", "job title", "jobtitle",
                        "customer need", "customer_need"],
    "search_volume":   ["search_volume", "volume", "search volume", "sv",
                        "lượng tìm kiếm", "searches"],
    "click_share":     ["click_share", "click share", "clicks", "ctr",
                        "tỷ lệ click"],
    "conversion_rate": ["conversion_rate", "conversion rate", "conv", "cvr",
                        "search_conversion", "search conversion",
                        "tỷ lệ chuyển đổi", "conversion"],
    "growth_rate":     ["growth_rate", "growth rate", "growth", "grow",
                        "growth_90", "growth_180",
                        "tốc độ tăng trưởng"],
    "niche_name":      ["niche_name", "niche", "customer_need", "customer need", "tab"],
}


# ─────────────────────────────────────────────────────────────────────────────
#  Helpers
# ─────────────────────────────────────────────────────────────────────────────

def _build_col_map(keys) -> dict[str, str]:
    """Map internal field names → actual column name present in the row."""
    lower_map = {k.lower().strip(): k for k in keys}
    col_map: dict[str, str] = {}
    for field, aliases in _COL_ALIASES.items():
        for alias in aliases:
            if alias.lower() in lower_map:
                col_map[field] = lower_map[alias.lower()]
                break
    return col_map


def _get(row: dict, col_map: dict, field: str, default=None):
    col = col_map.get(field)
    return row.get(col, default) if col else default


def _normalize_list(values: list[float]) -> list[float]:
    """Min-max normalize a list; returns 0 if all same."""
    nums = [v for v in values if v is not None and not (isinstance(v, float) and v != v)]
    if not nums:
        return [0.0] * len(values)
    lo, hi = min(nums), max(nums)
    rng = hi - lo or 1.0
    return [(v - lo) / rng if v is not None else 0.0 for v in values]


def _to_float(value) -> float:
    """Parse percentage strings and numeric values."""
    try:
        v = float(str(value).replace("%", "").strip())
        return v
    except (ValueError, TypeError):
        return 0.0


# ─────────────────────────────────────────────────────────────────────────────
#  §12  Relevance Scoring
# ─────────────────────────────────────────────────────────────────────────────

def score_relevance(search_term: str, product_type: str, mode: str,
                    niche_context: str = "") -> float:
    """§12 — core relevance score 0-1 (ported from relevance.js)."""
    t = (search_term or "").lower()
    product = PRODUCT_KEYWORDS.get(product_type.replace("_", ""), PRODUCT_KEYWORDS["mug"])

    # §12.1 Product baseline
    if any(kw in t for kw in product["strong"]):
        score = 1.00
    elif any(kw in t for kw in product["related"]):
        score = 0.80
    elif any(kw in t for kw in product["competing"]):
        score = 0.15
    else:
        score = 0.60  # neutral baseline

    # §12.4 Niche context boost
    if niche_context and len(niche_context) > 2:
        niche_words = [w for w in re.split(r"\s+", niche_context.lower()) if len(w) >= 3]
        if any(w in t for w in niche_words):
            score = min(1.0, score + 0.10)

    # §16.1 JobTitle mode
    if mode == "job_title":
        if any(kw in t for kw in JOB_BOOST):
            score = min(1.0, score + 0.15)
        if any(kw in t for kw in JOB_PENALTY):
            score = max(0.0, score - 0.20)

    # §16.2 Name mode
    elif mode == "name":
        if any(kw in t for kw in NAME_BOOST):
            score = min(1.0, score + 0.15)
        if any(kw in t for kw in NAME_PENALTY):
            score = max(0.0, score - 0.20)

    return round(score, 2)


def get_reject_reason(search_term: str, product_type: str) -> str | None:
    """§15.5 — return reject reason string or None."""
    t = (search_term or "").lower()
    product = PRODUCT_KEYWORDS.get(product_type.replace("_", ""), PRODUCT_KEYWORDS["mug"])

    for brand in BRAND_TERMS:
        if brand in t:
            return f'Branded term "{brand}" — potential IP risk'

    if t.strip() in TOO_BROAD:
        return "Too broad — not actionable for listing targeting"

    for kw in product["competing"]:
        if kw in t:
            return f'Competing product type "{kw}" — not relevant for {product_type}'

    return None


def should_reject(search_term: str, product_type: str, relevance: float) -> bool:
    """§15.5 hard reject check."""
    t = (search_term or "").lower()
    if any(b in t for b in BRAND_TERMS):
        return True
    if t.strip() in TOO_BROAD:
        return True
    if len(search_term or "") < 2:
        return True
    if relevance < 0.40:
        return True
    return False


# ─────────────────────────────────────────────────────────────────────────────
#  §14.2c  Intent Score
# ─────────────────────────────────────────────────────────────────────────────

def score_intent(search_term: str, mode: str) -> tuple[float, list[str]]:
    """§14.2c — intent score + matched intent types."""
    t = (search_term or "").lower()
    matched: list[str] = []
    score = 0.0

    for intent_type, (patterns, weight) in INTENT_PATTERNS.items():
        if any(p in t for p in patterns):
            matched.append(intent_type)
            score += weight

    # Mode amplification
    if mode == "job_title" and "role_query" in matched:
        score += 0.10
    if mode == "name" and "personalization_query" in matched:
        score += 0.10

    return min(1.0, score), matched


# ─────────────────────────────────────────────────────────────────────────────
#  §14  Synonym value (for backend scoring)
# ─────────────────────────────────────────────────────────────────────────────

def score_synonym_value(term: str, all_terms: list[str]) -> float:
    """Estimate uniqueness — words not appearing in any other term."""
    words = term.split()
    other_text = " ".join(t for t in all_terms if t != term)
    unique = sum(1 for w in words if len(w) >= 3 and w not in other_text)
    return min(1.0, unique / max(1, len(words)))


# ─────────────────────────────────────────────────────────────────────────────
#  §14.3  Composite scores
# ─────────────────────────────────────────────────────────────────────────────

def _keyword_score(rel, vol, clk, conv, trend) -> float:
    return rel * 0.40 + vol * 0.20 + clk * 0.15 + conv * 0.20 + trend * 0.05

def _title_score(rel, vol, conv, clk) -> float:
    return rel * 0.45 + vol * 0.20 + conv * 0.25 + clk * 0.10

def _bullet_score(rel, vol, clk, intent, trend) -> float:
    return rel * 0.30 + vol * 0.20 + clk * 0.20 + intent * 0.25 + trend * 0.05

def _backend_score(rel, synonym, vol, trend, clk, conv) -> float:
    return rel * 0.35 + synonym * 0.25 + vol * 0.15 + trend * 0.05 + clk * 0.10 + conv * 0.10

def _general_score(rel, vol, clk, conv) -> float:
    return rel * 0.40 + vol * 0.25 + clk * 0.15 + conv * 0.20


# ─────────────────────────────────────────────────────────────────────────────
#  §15  Role Assignment
# ─────────────────────────────────────────────────────────────────────────────

def _assign_roles(scored: list[dict], mode: str):
    count = len(scored)
    assigned: set[str] = set()

    # Collect tokens used in title/bullet for backend dedup (§8)
    used_tokens: set[str] = set()
    def add_tokens(term: str):
        for w in (term or "").lower().split():
            if len(w) >= 3:
                used_tokens.add(w)

    # §6.1 Title: 1 primary + max 2 support
    title_candidates = sorted(
        [s for s in scored
         if s["relevance"] >= 0.70 and s["title_score"] >= 0.40
         and len(s["keyword"].split()) <= 6],
        key=lambda s: s["title_score"], reverse=True
    )
    title_max = min(3, len(title_candidates))
    for tc in title_candidates[:title_max]:
        tc["role"] = "title"
        assigned.add(tc["keyword"])
        add_tokens(tc["keyword"])

    # §6.2 Bullet: relevance >= 0.50, bullet_score >= 0.30
    bullet_max = min(10, max(3, int(count * 0.25)))
    bullet_candidates = sorted(
        [s for s in scored
         if s["keyword"] not in assigned
         and s["relevance"] >= 0.50 and s["bullet_score"] >= 0.30],
        key=lambda s: s["bullet_score"], reverse=True
    )
    for bc in bullet_candidates[:bullet_max]:
        bc["role"] = "bullet"
        assigned.add(bc["keyword"])
        add_tokens(bc["keyword"])

    # §6.3 Description: relevance >= 0.40
    desc_max = min(10, int(count * 0.25))
    desc_candidates = sorted(
        [s for s in scored
         if s["keyword"] not in assigned and s["relevance"] >= 0.40],
        key=lambda s: s["general_score"], reverse=True
    )
    for dc in desc_candidates[:desc_max]:
        dc["role"] = "description"
        assigned.add(dc["keyword"])

    # §6.4 Backend: relevance >= 0.40 + token dedup (§8)
    for s in scored:
        if s["keyword"] in assigned:
            continue

        if s["relevance"] < 0.40:
            s["role"] = "excluded"
            continue

        # Skip if ALL tokens already used in title/bullet
        words = [w for w in s["keyword"].lower().split() if len(w) >= 3]
        novel_words = [w for w in words if w not in used_tokens]
        if words and not novel_words:
            s["role"] = "excluded"
            continue

        s["role"] = "backend"


# ─────────────────────────────────────────────────────────────────────────────
#  Main public class
# ─────────────────────────────────────────────────────────────────────────────

class KeywordScorer:
    """Desktop port of web app's Scorer + Relevance modules.

    Implements spec §12, §14, §15, §16, §19.
    """

    def score_all(self, rows: list[dict], mode: str, product_type: str) -> list[dict]:
        """
        Score, filter (§15.5), normalize (§14.1), and rank all rows.
        Returns list sorted descending by keyword_score.
        Also calls _assign_roles (§15) so each item has a 'role' field.
        """
        if not rows:
            return {
                "scored": [],
                "rejected": []
            }

        mode         = mode or "job_title"
        product_type = (product_type or "coffee_mug").replace("coffee_mug", "mug") \
                                                      .replace("t_shirt", "shirt") \
                                                      .replace("_", "")

        # Build column map from first row's keys
        col_map = _build_col_map(rows[0].keys())

        # Step 1: Compute relevance, extract raw metrics
        records: list[dict] = []
        for row in rows:
            term = str(_get(row, col_map, "search_term", "") or "").strip()
            if not term:
                continue

            niche_ctx = str(_get(row, col_map, "niche_name", "") or "")
            rel       = score_relevance(term, product_type, mode, niche_ctx)

            records.append({
                "_row":         row,
                "_col_map":     col_map,
                "keyword":      term,
                "niche":        niche_ctx,
                "relevance":    rel,
                "_raw_volume":  _to_float(_get(row, col_map, "search_volume",   0)),
                "_raw_click":   _to_float(_get(row, col_map, "click_share",     0)),
                "_raw_conv":    _to_float(_get(row, col_map, "conversion_rate", 0)),
                "_raw_growth":  _to_float(_get(row, col_map, "growth_rate",     0)),
            })

        # Step 2: Separate rejected from valid (§15.5)
        rejected = []
        valid    = []
        for rec in records:
            reason = get_reject_reason(rec["keyword"], product_type)
            if reason:
                rec["role"] = "rejected"
                rec["reject_reason"] = reason
                rejected.append(rec)
            elif should_reject(rec["keyword"], product_type, rec["relevance"]):
                rec["role"] = "rejected"
                rec["reject_reason"] = f"Low relevance ({rec['relevance']})"
                rejected.append(rec)
            else:
                valid.append(rec)

        if not valid:
            return {
                "scored": [],
                "rejected": rejected
            }

        # Step 3: Min-max normalize across valid set (§14.1)
        vol_norm   = _normalize_list([r["_raw_volume"] for r in valid])
        clk_norm   = _normalize_list([r["_raw_click"]  for r in valid])
        conv_norm  = _normalize_list([r["_raw_conv"]   for r in valid])
        trend_norm = _normalize_list([r["_raw_growth"] for r in valid])
        all_terms  = [r["keyword"].lower() for r in valid]

        # Step 4: Compute all scores
        scored: list[dict] = []
        for i, rec in enumerate(valid):
            rel    = rec["relevance"]
            vol    = vol_norm[i]
            clk    = clk_norm[i]
            conv   = conv_norm[i]
            trend  = trend_norm[i]
            intent, intent_types = score_intent(rec["keyword"], mode)
            synonym = score_synonym_value(rec["keyword"].lower(), all_terms)

            entry = {
                "keyword":      rec["keyword"],
                "niche":        rec["niche"],
                # §14.2 Raw-kept (for display)
                "volume_raw":   rec["_raw_volume"],
                "click_raw":    rec["_raw_click"],
                "conv_raw":     rec["_raw_conv"],
                "growth_raw":   rec["_raw_growth"],
                # Normalized (for UI display)
                "relevance":    round(rel,    2),
                "volume":       round(vol,    2),
                "click":        round(clk,    2),
                "conversion":   round(conv,   2),
                "growth":       round(trend,  2),
                "intent_score": round(intent, 2),
                "intent_types": intent_types,
                "synonym_value": round(synonym, 2),
                # §14.3 composite + role scores
                "kw_score":     round(_keyword_score(rel, vol, clk, conv, trend), 4),
                "title_score":  round(_title_score(rel, vol, conv, clk),           4),
                "bullet_score": round(_bullet_score(rel, vol, clk, intent, trend), 4),
                "backend_score":round(_backend_score(rel, synonym, vol, trend, clk, conv), 4),
                "general_score":round(_general_score(rel, vol, clk, conv),        4),
                "role":         None,  # assigned by _assign_roles
            }
            scored.append(entry)

        # Step 5: Assign roles §15
        _assign_roles(scored, mode)

        # Sort by keyword_score descending
        scored.sort(key=lambda x: x["kw_score"], reverse=True)

        return {
            "scored": scored,
            "rejected": rejected
        }

    # ── §19 Niche Opportunity Ranking ─────────────────────────────────────

    def rank_niches(self, scored: list[dict]) -> list[dict]:
        """§19 — group scored keywords by niche and compute opportunity score."""
        groups: dict[str, list[dict]] = {}
        for kw in scored:
            niche = kw.get("niche") or "Unknown"
            groups.setdefault(niche, []).append(kw)

        niches = []
        for name, terms in groups.items():
            def _avg(key):
                vals = [t.get(key, 0) for t in terms]
                return sum(vals) / len(vals) if vals else 0.0

            opportunity = (
                _avg("relevance")  * 0.30 +
                _avg("volume")     * 0.25 +
                _avg("conversion") * 0.20 +
                _avg("click")      * 0.15 +
                _avg("growth")     * 0.10
            )
            niches.append({
                "name":             name,
                "term_count":       len(terms),
                "total_volume":     sum(t.get("volume_raw", 0) for t in terms),
                "avg_relevance":    round(_avg("relevance"),  2),
                "avg_volume":       round(_avg("volume"),     2),
                "avg_conversion":   round(_avg("conversion"), 2),
                "avg_click":        round(_avg("click"),      2),
                "avg_growth":       round(_avg("growth"),     2),
                "opportunity_score":round(opportunity,        2),
                "top_terms": [t["keyword"] for t in
                              sorted(terms, key=lambda t: t["kw_score"], reverse=True)[:5]],
            })

        return sorted(niches, key=lambda n: n["opportunity_score"], reverse=True)
