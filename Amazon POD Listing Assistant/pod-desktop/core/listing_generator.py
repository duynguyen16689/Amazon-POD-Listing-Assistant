"""
ListingGenerator — nâng cấp theo spec v2 Section 12.

Title pattern: [Entity] [Primary Angle] [Product Type] [Occasion]
- Keyword strategy từ POE quyết định SEO structure
- Quote/design quyết định creative angle
- Entity quyết định biến thể scale

Spec rules:
- title: primary keyword đầu, entity, product type, occasion/angle — max 200 chars
- bullet_points: 5 bullets = recipient, context, angle, quality, identity — starts with CAPS label
- description: storytelling — sản phẩm dành cho ai, vì sao quote phù hợp, ngữ cảnh quà tặng
- search_terms: synonyms + alternate phrasing + modifiers — NO copy from title, max 250 bytes
"""
import json
from openai import OpenAI


LISTING_SYSTEM_PROMPT = """You are an expert Amazon product listing copywriter, specializing in Print-on-Demand (POD) products.
Your listings are optimized for Amazon SEO while remaining natural, buyer-friendly, and angle-specific.
Always return valid JSON only, no markdown fences."""


class ListingGenerator:
    """Generate Amazon POD listing via OpenAI — spec v2 compliant."""

    def __init__(self, api_key: str, base_url: str = None, model: str = "gpt-5.4-mini"):
        kwargs = {"api_key": api_key}
        if base_url:
            kwargs["base_url"] = base_url
        self.client = OpenAI(**kwargs)
        self.model = model

    def generate(
        self,
        entity: str,
        niche: str,
        angle: str,
        product_type: str,
        primary_keyword: str,
        supporting_keywords: list[str],
        quote: str,
        tone: str = "balanced",
        selected_angles: list[str] = None,
    ) -> dict:
        """
        Generate a full Amazon listing.

        Returns dict with keys:
            title, bullet_points (list[5]), description, search_terms (str)
        """
        angles_str = ", ".join(selected_angles) if selected_angles else angle
        supporting_str = ", ".join(supporting_keywords[:6]) if supporting_keywords else ""

        prompt = f"""Generate a complete Amazon POD product listing for a {product_type}.

=== CONTEXT ===
Entity: {entity}
Niche: {niche}
Angle(s): {angles_str}
Tone of Voice: {tone}
Primary Keyword (from POE analysis): {primary_keyword}
Supporting Keywords: {supporting_str}
Design Quote: {quote}

=== RULES ===

TITLE (max 200 chars):
- Pattern: [Entity] [Primary Keyword or Angle Phrase] [Product Type] [Occasion if fits]
- Must include entity + primary_keyword + product_type
- Add occasion or angle naturally at the end if space allows
- Do NOT keyword-stuff — keep it natural and readable

BULLET POINTS (exactly 5):
- Each bullet starts with an ALL CAPS descriptive label followed by colon
- Bullet 1: Who it's for (target recipient + occasion)
- Bullet 2: Usage context (when/where they use it)
- Bullet 3: Angle/design message (tie to quote and angle)
- Bullet 4: Product quality & specs
- Bullet 5: Gift / identity statement (who identifies with this)

DESCRIPTION (2-3 paragraphs):
- Para 1: Who this product is for and why
- Para 2: Why the quote/design fits the recipient perfectly
- Para 3: Gifting context / call to action

SEARCH TERMS (max 250 bytes, space-separated):
- Only synonyms, alternate phrasing, buyer-intent terms NOT in title
- Do NOT copy title verbatim
- No repetition from title or bullet labels

Return JSON only:
{{
  "title": "...",
  "bullet_points": ["LABEL: ...", "LABEL: ...", "LABEL: ...", "LABEL: ...", "LABEL: ..."],
  "description": "...",
  "search_terms": "..."
}}"""

        response = self.client.chat.completions.create(
            model=self.model,
            messages=[
                {"role": "system", "content": LISTING_SYSTEM_PROMPT},
                {"role": "user", "content": prompt},
            ],
            response_format={"type": "json_object"},
        )
        return json.loads(response.choices[0].message.content)
