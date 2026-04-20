"""
QuoteGenerator — Desktop port of QuoteEngine
Spec: §9 (quote rules), §13.1 (scoring)

Supports two generation modes:
1. Deterministic template-based generation (offline, no API)
2. AI-powered generation via OpenAI (online, requires API key)

This module ONLY generates quotes — no listing fields.
"""
from __future__ import annotations
import json
import re
from typing import Optional

try:
    from openai import OpenAI
except ImportError:
    OpenAI = None  # AI mode unavailable


# ── §9.3 Name Mode Templates ────────────────────────────────────
NAME_TEMPLATES: dict[str, list[str]] = {
    "funny": [
        "[Name] Needs Coffee Before People",
        "Coffee First, [Name] Later",
        "Fueled by Coffee and [Name] Energy",
        "[Name] Runs on Coffee and Sarcasm",
        "Don't Talk to [Name] Before Coffee",
        "[Name]: Powered by Caffeine",
        "Step Aside, [Name] Hasn't Had Coffee Yet",
        "I'm [Name] and I Need More Coffee",
        "[Name] Mode: Do Not Disturb Until Caffeinated",
        "[Name] + Coffee = Functioning Human",
    ],
    "personalized": [
        "This Mug Belongs to [Name]",
        "It's a [Name] Thing",
        "[Name]'s Mug — Hands Off",
        "[Name] — One of a Kind",
        "Officially [Name]'s Favorite Mug",
        "Made for [Name]",
        "[Name]'s Daily Dose",
        "Reserved for [Name]",
    ],
    "cute": [
        "[Name] Is Kind of a Big Deal",
        "Have a Great Day, [Name]",
        "[Name] Makes the World Better",
        "Be Yourself, [Name] — Everyone Else Is Taken",
        "[Name] — Cute but Caffeinated",
        "Smile, [Name]!",
        "[Name] Sparkles Before Noon",
    ],
    "gift": [
        "For the One and Only [Name]",
        "[Name] Deserves the Best",
        "To [Name], with Love",
        "A Little Something for [Name]",
        "Cheers to [Name]!",
        "You Are Amazing, [Name]",
        "[Name]'s Happy Place Starts Here",
    ],
    "appreciation": [
        "Thank You, [Name] — You Are Awesome",
        "[Name], You Make a Difference",
        "The World Needs More People Like [Name]",
        "[Name] — Appreciated More Than Words Can Say",
        "[Name], You Are Valued",
    ],
    "motivational": [
        "[Name] Can and [Name] Will",
        "Be Fearless, [Name]",
        "[Name] Is Unstoppable",
        "Dream Big, [Name]",
        "[Name] — Born to Shine",
    ],
    "sarcastic": [
        "[Name] Tolerates You",
        "[Name] Is Silently Judging You",
        "[Name]'s Patience Is Running Low",
        "Careful, [Name] Hasn't Had Coffee",
        "[Name] Didn't Sign Up for This",
        "[Name] Pretends to Like Mornings",
    ],
}

# ── §9.4 JobTitle Mode Templates ──────────────────────────────────
JOB_TEMPLATES: dict[str, list[str]] = {
    "funny": [
        "Part [JobTitle], Part Badass",
        "Coffee Powered [JobTitle]",
        "[JobTitle]: Because Badass Isn't a Job Title",
        "World's Okayest [JobTitle]",
        "[JobTitle] by Day, Superhero by Night",
        "I Survived Another Day as a [JobTitle]",
        "Keep Calm, the [JobTitle] Is Here",
        "Official [JobTitle] — Warning: May Talk About Work",
        "Being a [JobTitle] Is Easy — Said No One Ever",
    ],
    "pride": [
        "Proud [JobTitle]",
        "Born to Be a [JobTitle]",
        "It's a [JobTitle] Thing — You Wouldn't Understand",
        "[JobTitle] Life Chose Me",
        "Everything I Am Started with Being a [JobTitle]",
        "[JobTitle] and Loving Every Minute",
        "Trust Me, I'm a [JobTitle]",
        "Best [JobTitle] in the Game",
    ],
    "appreciation": [
        "Thank You for Being an Amazing [JobTitle]",
        "The Best [JobTitle]s Inspire Us to Be Better",
        "A [JobTitle] Who Truly Cares — That's Rare",
        "[JobTitle]s Plant Seeds That Grow Forever",
        "To the World You Are a [JobTitle] — To Us You Are the World",
        "Making a Difference One Day at a Time",
    ],
    "retirement": [
        "Retired [JobTitle] — I Earned This",
        "Retired [JobTitle]: Chapter Two Begins Now",
        "Officially Retired [JobTitle] — Adventure Awaits",
        "Cheers to the Best [JobTitle] Retiring This Year",
        "Finally Free — Retired [JobTitle]",
    ],
    "gift": [
        "[JobTitle] Fuel",
        "Best [JobTitle] Ever",
        "World's Greatest [JobTitle]",
        "This Is My [JobTitle] Mug",
        "For the [JobTitle] Who Has Everything — Almost",
        "This [JobTitle] Deserves a Great Mug",
    ],
    "sarcastic": [
        "Being a [JobTitle] Is My Cardio",
        "[JobTitle]'s Salary Doesn't Match the Effort",
        "Underpaid [JobTitle] — Overpowered Attitude",
        "[JobTitle] Mode: Permanent Sigh",
        "[JobTitle] — I've Seen Things",
    ],
    "motivational": [
        "[JobTitle] — Making It Happen Every Day",
        "Built Different — [JobTitle] Edition",
        "Hustle Hard, [JobTitle] Harder",
        "Dream. Lead. [JobTitle].",
        "[JobTitle] — On a Mission",
    ],
}

# ── Constants ──────────────────────────────────────────────────
IDEAL_WORD_MIN = 2
IDEAL_WORD_MAX = 8
ACCEPTABLE_WORD_MAX = 12
PASS_SCORE = 70

BRAND_TERMS = [
    "disney", "marvel", "nike", "starbucks", "coca cola", "nfl", "nba",
]
OFFENSIVE_TERMS = ["fuck", "shit", "damn", "hell", "ass"]


# ── Helpers ────────────────────────────────────────────────────

def _title_case(s: str) -> str:
    return " ".join(w.capitalize() for w in s.split())


def _resolve_template(template: str, entity: str, mode: str) -> str:
    import datetime
    year = datetime.datetime.now().year
    if mode == "name":
        return (
            template
            .replace("[Name]", _title_case(entity))
            .replace("[name]", entity.lower())
            .replace("[Year]", str(year))
        )
    else:
        return (
            template
            .replace("[JobTitle]", _title_case(entity))
            .replace("[jobtitle]", entity.lower())
            .replace("[Year]", str(year))
        )


def _detect_families(tone: str, angle: str, mode: str) -> list[str]:
    families: set[str] = set()
    lt = (tone or "").lower()
    la = (angle or "").lower()

    if "funny" in lt or "humor" in lt or "playful" in lt:
        families.add("funny")
    if "sarcas" in lt or "dark" in lt:
        families.add("sarcastic")
    if "warm" in lt or "heartfelt" in lt:
        families.add("appreciation")
    if "motivat" in lt or "inspir" in lt:
        families.add("motivational")

    if "funny" in la or "humor" in la:
        families.add("funny")
    if "appreciat" in la or "sentiment" in la:
        families.add("appreciation")
    if "pride" in la or "identity" in la:
        families.add("pride")
    if "retirement" in la or "milestone" in la:
        families.add("retirement")
    if "gift" in la:
        families.add("gift")
    if "cute" in la or "sweet" in la:
        families.add("cute")
    if "sarcas" in la:
        families.add("sarcastic")

    if not families:
        families.add("funny")
        families.add("gift")
        if mode == "name":
            families.add("personalized")
            families.add("cute")
        else:
            families.add("pride")
            families.add("appreciation")

    return list(families)


# ── §13.1 Quote Scoring ───────────────────────────────────────

def _score_quote(
    quote: str,
    entity: str = "",
    niche: str = "",
    tone: str = "",
    mode: str = "job_title",
    style_profile: dict | None = None,
) -> dict:
    words = quote.strip().split()
    wc = len(words)
    lq = quote.lower()
    total = 0
    breakdown = {}
    flags: list[dict] = []

    # 1. Readability (20)
    if IDEAL_WORD_MIN <= wc <= IDEAL_WORD_MAX:
        readability = 20
    elif wc <= ACCEPTABLE_WORD_MAX:
        readability = 14
    else:
        readability = 5
        flags.append({"type": "warn", "msg": f"Too long ({wc} words)"})
    if wc < IDEAL_WORD_MIN:
        readability = 8
    if "[" in quote or "]" in quote:
        readability = 0
        flags.append({"type": "error", "msg": "Unresolved placeholder"})
    breakdown["readability"] = readability
    total += readability

    # 2. Personalization (15)
    if entity and entity.lower() in lq:
        personalization = 15
    elif entity:
        personalization = 5
    else:
        personalization = 0
    breakdown["personalization"] = personalization
    total += personalization

    # 3. Niche/tone fit (15)
    niche_fit = 8
    ln = (niche or "").lower()
    if ln and ln in lq:
        niche_fit += 4
    tone_patterns = {
        "funny": r"funny|humor|badass|okayest",
        "warm": r"thank|love|appreciate|valued|care",
        "sarcastic": r"sarcas|judging|tolerate|patience|sigh",
        "motivational": r"dream|mission|unstoppable|fearless|hustle",
    }
    tp = tone_patterns.get((tone or "").lower(), "")
    if tp and re.search(tp, lq, re.I):
        niche_fit += 3
    breakdown["niche_fit"] = min(15, niche_fit)
    total += breakdown["niche_fit"]

    # 4. Print suitability (15)
    print_suit = 15
    if wc > ACCEPTABLE_WORD_MAX:
        print_suit -= 8
    if len(quote) > 70:
        print_suit -= 5
    freq: dict[str, int] = {}
    for w in words:
        k = w.lower()
        if len(k) > 3:
            freq[k] = freq.get(k, 0) + 1
    if any(c > 3 for c in freq.values()):
        print_suit -= 6
        flags.append({"type": "warn", "msg": "Keyword stuffing"})
    punct_count = len(re.findall(r"[!?.,;:\u2014-]", quote))
    if punct_count > 4:
        print_suit -= 3
    breakdown["print_suitability"] = max(0, print_suit)
    total += breakdown["print_suitability"]

    # 5. Emotion fit (10)
    emotion = 5
    if re.search(r"badass|superhero|fuel|powered|caffeinated|survived|sigh|judging|cardio", lq, re.I):
        emotion += 3
    if re.search(r"love|amazing|valued|awesome|best|great|sparkle|shine", lq, re.I):
        emotion += 2
    breakdown["emotion_fit"] = min(10, emotion)
    total += breakdown["emotion_fit"]

    # 6. Style compatibility (15)
    style_compat = 10
    if style_profile:
        avoid = (
            style_profile.get("elements_to_avoid", "")
            or style_profile.get("elementsToAvoid", "")
        ).lower()
        if "serious" in avoid and re.search(r"serious|formal", lq):
            style_compat -= 5
        if "cute" in avoid and re.search(r"cute|adorable|sweet", lq):
            style_compat -= 5
        inc = (
            style_profile.get("elements_to_include", "")
            or style_profile.get("elementsToInclude", "")
        ).lower()
        if "text emphasis" in inc and wc <= IDEAL_WORD_MAX:
            style_compat += 3
        if "badge" in inc and re.search(r"proud|official|certified", lq):
            style_compat += 2
    breakdown["style_compat"] = max(0, min(15, style_compat))
    total += breakdown["style_compat"]

    # 7. Safety (10)
    safety = 10
    if any(b in lq for b in BRAND_TERMS):
        safety = 0
        flags.append({"type": "error", "msg": "Brand/IP risk"})
    if any(w in lq for w in OFFENSIVE_TERMS):
        safety -= 5
        flags.append({"type": "warn", "msg": "Potentially offensive"})
    breakdown["safety"] = max(0, safety)
    total += breakdown["safety"]

    return {"score": min(100, total), "breakdown": breakdown, "flags": flags}


# ── Main class ─────────────────────────────────────────────────

class QuoteGenerator:
    """Generate and score quote candidates — spec §9 + §13.1 compliant.

    Two modes:
    - generate_deterministic(): template-based, offline
    - generate_ai(): OpenAI-powered, online
    """

    def __init__(
        self,
        api_key: str = "",
        base_url: str | None = None,
        model: str = "gpt-5.4-mini",
    ):
        self.api_key = api_key
        self.base_url = base_url
        self.model = model
        self._client: Optional[OpenAI] = None

    def _get_client(self):
        if self._client is None:
            if not OpenAI:
                raise RuntimeError("openai package not installed")
            if not self.api_key:
                raise RuntimeError("API key not configured")
            kwargs = {"api_key": self.api_key}
            if self.base_url:
                kwargs["base_url"] = self.base_url
            self._client = OpenAI(**kwargs)
        return self._client

    # ── Deterministic generation ─────────────────────────────────

    def generate_deterministic(
        self,
        mode: str,
        value: str,
        niche: str = "",
        tone: str = "funny",
        angle: str = "",
        style_profile: dict | None = None,
    ) -> dict:
        """Generate 10-30 template-based quotes. No API needed."""
        mode = "name" if mode == "name" else "job_title"
        bank = NAME_TEMPLATES if mode == "name" else JOB_TEMPLATES
        families = _detect_families(tone, angle, mode)

        results = []
        seen: set[str] = set()

        # Primary families
        for family in families:
            for tpl in bank.get(family, []):
                q = _resolve_template(tpl, value, mode)
                nq = q.lower().strip()
                if nq in seen:
                    continue
                seen.add(nq)
                qa = _score_quote(q, value, niche, tone, mode, style_profile)
                rejected = (
                    any(f["type"] == "error" for f in qa["flags"])
                    or qa["score"] < PASS_SCORE
                    or len(q.split()) > ACCEPTABLE_WORD_MAX
                )
                results.append({
                    "quote": q,
                    "family": family,
                    "score": qa["score"],
                    "breakdown": qa["breakdown"],
                    "flags": qa["flags"],
                    "rejected": rejected,
                })

        # Fill remaining families up to 30
        for family in bank:
            if family in families:
                continue
            if len(results) >= 30:
                break
            for tpl in bank.get(family, []):
                if len(results) >= 30:
                    break
                q = _resolve_template(tpl, value, mode)
                nq = q.lower().strip()
                if nq in seen:
                    continue
                seen.add(nq)
                qa = _score_quote(q, value, niche, tone, mode, style_profile)
                rejected = (
                    any(f["type"] == "error" for f in qa["flags"])
                    or qa["score"] < PASS_SCORE
                    or len(q.split()) > ACCEPTABLE_WORD_MAX
                )
                results.append({
                    "quote": q,
                    "family": family,
                    "score": qa["score"],
                    "breakdown": qa["breakdown"],
                    "flags": qa["flags"],
                    "rejected": rejected,
                })

        results.sort(key=lambda r: r["score"], reverse=True)
        candidates = [r for r in results if not r["rejected"]]
        rejected = [r for r in results if r["rejected"]]

        return {
            "candidates": candidates,
            "top_candidates": candidates[:5],
            "rejected": rejected,
            "total_generated": len(results),
        }

    # ── AI generation (legacy compat + spec extension) ────────────

    def generate_ai(
        self,
        entity: str,
        niche: str,
        angle: str,
        product_type: str,
        tone: str = "balanced",
        style_name: str = "",
        count: int = 15,
    ) -> tuple[list[str], str]:
        """Generate quotes via OpenAI. Returns (all_quotes, best_quote)."""
        client = self._get_client()
        prompt = f"""Generate {count} short quotes for a POD {product_type} design.

=== CONTEXT ===
Entity/Recipient: {entity}
Niche: {niche}
Angle: {angle}
Tone of Voice: {tone}
Style: {style_name}

=== RULES ===
- Ideal: 2 to 8 words per quote (max 12 if the layout remains readable)
- Natural printable text — must look great on a physical product
- Match the angle: {angle}
- Match the tone: {tone}
- No keyword stuffing — this is for design, not SEO
- Suitable for printing on a {product_type}
- Avoid generic phrases like "Best Ever" or "Number One"
- Mix different formats: statement, question, short phrase, humor depending on angle
- No brand names, no copyrighted references

Return JSON:
{{ "quotes": ["quote 1", ..., "quote {count}"], "best_quote": "the single best option" }}"""

        response = client.chat.completions.create(
            model=self.model,
            messages=[
                {"role": "system", "content": (
                    "You are a creative writer specializing in Print-on-Demand product quotes. "
                    "You write short, natural, printable text for mugs, shirts, posters, and blankets. "
                    "Your quotes are witty, heartfelt, or funny depending on the angle — never generic. "
                    "Always return valid JSON only."
                )},
                {"role": "user", "content": prompt},
            ],
            response_format={"type": "json_object"},
        )
        data = json.loads(response.choices[0].message.content)
        quotes = data.get("quotes", [])
        best = data.get("best_quote", quotes[0] if quotes else "")
        return quotes, best

    # ── Score a single quote ─────────────────────────────────────

    def score_quote(
        self, quote: str, entity: str = "", niche: str = "",
        tone: str = "", mode: str = "job_title", style_profile: dict | None = None,
    ) -> dict:
        qa = _score_quote(quote, entity, niche, tone, mode, style_profile)
        return {
            "score": qa["score"],
            "breakdown": qa["breakdown"],
            "flags": qa["flags"],
            "passed": qa["score"] >= PASS_SCORE,
        }

    # ── Legacy compat ────────────────────────────────────────────

    def generate(self, entity: str, niche: str, angle: str,
                 product_type: str, tone: str = "balanced",
                 style_name: str = "", count: int = 8) -> list[str]:
        """Legacy: generate via AI and return list of quotes."""
        quotes, _ = self.generate_ai(entity, niche, angle, product_type, tone, style_name, count)
        return quotes

    def generate_with_best(self, entity: str, niche: str, angle: str,
                           product_type: str, tone: str = "balanced",
                           style_name: str = "", count: int = 8) -> tuple[list[str], str]:
        """Legacy: generate via AI and return (quotes, best)."""
        return self.generate_ai(entity, niche, angle, product_type, tone, style_name, count)
