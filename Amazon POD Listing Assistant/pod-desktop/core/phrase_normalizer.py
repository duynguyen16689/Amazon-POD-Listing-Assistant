"""
PhraseNormalizer — fix repeated product tokens (mug mug) and deduplicate phrases.

Rules:
- Title and bullet points: only remove repeated bigrams, keep original case.
- Search terms: full normalize (lowercase + remove repeated token + dedupe).
"""
import re


PRODUCT_TOKENS = [
    "mug", "shirt", "t-shirt", "tshirt", "poster", "blanket",
    "hoodie", "sweatshirt", "canvas", "pillow", "tote",
]


class PhraseNormalizer:
    """Normalize phrases and fix duplicate tokens like 'mug mug'."""

    # ── Public API ─────────────────────────────────────────────

    def normalizeSearchPhrase(self, phrase: str, product_token: str) -> str:
        """Full normalize for search terms: lowercase + collapse repeated tokens."""
        phrase = phrase.lower().strip()
        phrase = re.sub(r"\s+", " ", phrase)
        phrase = self.removeRepeatedProductToken(phrase, product_token)
        return phrase

    def removeRepeatedProductToken(self, phrase: str, token: str) -> str:
        """Remove consecutive repeated occurrences of `token` (case-insensitive)."""
        pattern = rf"(?i)({re.escape(token)})((?:\s+{re.escape(token)})+)"
        # Replace keeping the case of the first occurrence
        return re.sub(pattern, r"\1", phrase).strip()

    def dedupeSecondaryPhrases(self, phrases: list[str], product_token: str) -> list[str]:
        """Deduplicate a list of search phrases (lowercased comparison)."""
        seen: set[str] = set()
        result: list[str] = []
        for p in phrases:
            key = self.normalizeSearchPhrase(p, product_token)
            if key not in seen:
                seen.add(key)
                result.append(p)  # keep original case
        return result

    def clean_listing(self, listing: dict, product_token: str) -> dict:
        """
        Apply normalization to a listing dict.

        - title: remove repeated product bigrams only, keep original case
        - bullet_points: same as title per bullet
        - description: remove repeated bigrams, keep original case
        - search_terms: full normalize (lowercase + dedupe)
        """
        cleaned: dict = {}
        for key, value in listing.items():
            if key == "search_terms":
                if isinstance(value, str):
                    cleaned[key] = self.normalizeSearchPhrase(value, product_token)
                elif isinstance(value, list):
                    cleaned[key] = self.dedupeSecondaryPhrases(value, product_token)
                else:
                    cleaned[key] = value
            elif key in ("title", "description"):
                if isinstance(value, str):
                    cleaned[key] = self.removeRepeatedProductToken(value, product_token)
                else:
                    cleaned[key] = value
            elif key == "bullet_points":
                if isinstance(value, list):
                    cleaned[key] = [
                        self.removeRepeatedProductToken(b, product_token)
                        for b in value
                    ]
                elif isinstance(value, str):
                    cleaned[key] = self.removeRepeatedProductToken(value, product_token)
                else:
                    cleaned[key] = value
            else:
                cleaned[key] = value
        return cleaned

    # ── Legacy aliases (backward compat) ──────────────────────

    def normalize(self, phrase: str, product_token: str) -> str:
        """Alias for normalizeSearchPhrase."""
        return self.normalizeSearchPhrase(phrase, product_token)

    def dedupe(self, phrases: list[str], product_token: str) -> list[str]:
        """Alias for dedupeSecondaryPhrases."""
        return self.dedupeSecondaryPhrases(phrases, product_token)
