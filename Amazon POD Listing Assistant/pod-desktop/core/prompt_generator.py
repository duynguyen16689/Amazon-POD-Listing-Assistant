"""
PromptGenerator — Desktop port of PromptBuilder
Spec: §10 (prompt rules), §13.2 (prompt scoring)

Generates structured image prompts for POD designs.
Does NOT generate listing fields (title, bullets, description, search terms).
"""
from __future__ import annotations
import re


# ── Product context map ────────────────────────────────────────
PRODUCT_CONTEXT = {
    "mug": {
        "surface": "Ceramic Coffee Mug",
        "print_notes": "wrap-around mug design, high contrast for ceramic printing",
        "ratio": "1:1",
    },
    "shirt": {
        "surface": "T-Shirt",
        "print_notes": "chest print design, suitable for DTG printing on fabric",
        "ratio": "1:1",
    },
    "poster": {
        "surface": "Poster",
        "print_notes": "print-ready poster design, high DPI for large format printing",
        "ratio": "2:3",
    },
    "blanket": {
        "surface": "Throw Blanket",
        "print_notes": "blanket print design, repeating or centered motif",
        "ratio": "3:4",
    },
}


class PromptGenerator:
    """Generate print-ready POD image prompts — spec §10 compliant."""

    def build_main_prompt(
        self,
        quote: str,
        style: dict,
        design_controls: dict | None = None,
    ) -> str:
        """§10.4 — Build the main structured prompt."""
        if not quote:
            raise ValueError("Quote is required")
        if not style:
            raise ValueError("Style profile is required")

        dc = design_controls or {}
        product_type = dc.get("product_type", "mug")
        ctx = PRODUCT_CONTEXT.get(product_type, PRODUCT_CONTEXT["mug"])

        design_type = dc.get("design_type", "typography")
        background = dc.get("background", "white")
        layout_pref = dc.get("layout_preference", "centered")
        graphic_subject = dc.get("graphic_subject", "")
        max_colors = dc.get("max_color_count", 4)

        visual_dir = style.get("visual_direction", style.get("visualDirection", ""))
        font_mood = style.get("font_mood", style.get("fontMood", ""))
        color_hints = style.get("color_hints", style.get("colorHints", ""))
        style_name = style.get("style_name", style.get("styleName", "Typography Quote"))

        el_include = style.get("elements_to_include", style.get("elementsToInclude", ""))
        el_avoid = style.get("elements_to_avoid", style.get("elementsToAvoid", ""))
        if isinstance(el_include, list):
            el_include = ", ".join(el_include)
        if isinstance(el_avoid, list):
            el_avoid = ", ".join(el_avoid)

        bg_instruction = (
            "transparent-look background" if background == "transparent-look"
            else "clean white background"
        )

        # §10.6 design type logic
        if design_type == "typography_plus_graphic":
            dt_note = (
                f"Add {graphic_subject or 'a small supporting icon'} only if it supports "
                "the quote and does not overpower the text."
            )
        else:
            dt_note = (
                "This is a pure typography design — no illustrations or graphic "
                "elements unless part of the text styling."
            )

        parts = [
            f"Create a standalone print-ready artwork for a {ctx['surface']} "
            f"on a {bg_instruction}, not a mug mockup and not a product photo.",
            f'Use the exact text: "{quote}".',
            f"Create a highly readable {layout_pref} typography composition "
            f"in a {style_name} style.",
        ]

        if visual_dir:
            parts.append(f"Visual direction: {visual_dir}.")
        if font_mood:
            parts.append(f"Font mood: {font_mood}.")
        if color_hints:
            parts.append(f"Color hints: {color_hints}.")
        if el_include:
            parts.append(f"Include: {el_include}.")
        if el_avoid:
            parts.append(f"Avoid: {el_avoid}.")

        parts.append("Keep the design clean, balanced, and suitable for POD printing.")
        parts.append(f"Use no more than {max_colors} colors.")
        parts.append(dt_note)
        parts.append(
            "No background scene, no realistic environment, "
            "no extra text, and no spelling errors."
        )

        return " ".join(parts)

    def build_negative_prompt(self, style: dict | None = None) -> str:
        """§10.5 — Build negative prompt."""
        forbidden = [
            "No mockup", "no mug photo", "no hands", "no kitchen scene",
            "no table", "no countertop", "no realistic environment",
            "no extra text", "no misspelled words", "no blurry text",
            "no watermark", "no packaging", "no duplicated letters",
            "no random symbols", "no cluttered background",
        ]

        if style:
            el_avoid = style.get("elements_to_avoid", style.get("elementsToAvoid", ""))
            if isinstance(el_avoid, list):
                el_avoid = ", ".join(el_avoid)
            if el_avoid:
                forbidden.append(f"no {el_avoid.lower()}")

        return ", ".join(forbidden) + "."

    def build_for_quote(
        self,
        quote: str,
        style: dict,
        design_controls: dict | None = None,
    ) -> dict:
        """Build main + negative + variants for a quote."""
        if not quote or not style:
            return {"main": "", "negative": "", "variants": []}

        dc = design_controls or {}
        main = self.build_main_prompt(quote, style, dc)
        negative = self.build_negative_prompt(style)

        variants = [
            self._variant_concise(quote, style, dc),
            self._variant_creative(quote, style, dc),
            self._variant_badge(quote, style, dc),
        ]

        return {"main": main, "negative": negative, "variants": variants}

    def score_prompt(self, prompt: str, negative: str, style: dict | None = None) -> dict:
        """§13.2 — Score a prompt 0-100. Pass >= 75."""
        total = 0
        breakdown = {}
        lp = (prompt or "").lower()

        # 1. Text clarity (20)
        tc = 12
        if "exact text" in lp or "quote" in lp:
            tc += 4
        if "readable" in lp:
            tc += 4
        breakdown["text_clarity"] = min(20, tc)
        total += breakdown["text_clarity"]

        # 2. Layout (20)
        la = 10
        if re.search(r"centered|stacked|badge|composition", lp):
            la += 5
        if re.search(r"typography|font|serif", lp):
            la += 5
        breakdown["layout"] = min(20, la)
        total += breakdown["layout"]

        # 3. POD readiness (15)
        pr = 5
        if "print-ready" in lp or "pod" in lp:
            pr += 5
        if "no mockup" in lp or "not a mug mockup" in lp:
            pr += 5
        breakdown["pod_readiness"] = min(15, pr)
        total += breakdown["pod_readiness"]

        # 4. Style match (20)
        sm = 10
        sn = (style or {}).get("style_name", (style or {}).get("styleName", ""))
        if sn and sn.lower() in lp:
            sm += 5
        if "visual direction" in lp:
            sm += 5
        breakdown["style_match"] = min(20, sm)
        total += breakdown["style_match"]

        # 5. Background compliance (10)
        bg = 0
        if "white background" in lp or "transparent" in lp:
            bg = 10
        elif "background" in lp:
            bg = 5
        breakdown["bg_compliance"] = min(10, bg)
        total += breakdown["bg_compliance"]

        # 6. Negative completeness (10)
        ln = (negative or "").lower()
        required = ["mockup", "hands", "kitchen", "table", "watermark", "misspelled"]
        matched = sum(1 for r in required if r in ln)
        nc = round(matched / len(required) * 10)
        breakdown["negative_completeness"] = nc
        total += nc

        # 7. Rule compliance (5)
        rc = 3
        if "avoid" in lp or "no background scene" in lp:
            rc += 2
        breakdown["rule_compliance"] = min(5, rc)
        total += breakdown["rule_compliance"]

        return {"score": min(100, total), "breakdown": breakdown, "passed": total >= 75}

    # ── Legacy compat ────────────────────────────────────────────

    def generate(self, quote: str, style: dict, product_type: str) -> str:
        """Legacy: simple prompt generation."""
        return self.build_main_prompt(quote, style, {"product_type": product_type})

    def generate_with_context(
        self, quote: str, style: dict, product_type: str,
        entity: str = "", angle: str = "", niche: str = "",
    ) -> str:
        """Legacy: prompt with context."""
        base = self.generate(quote, style, product_type)
        ctx_parts = []
        if niche:
            ctx_parts.append(f"Designed for the {niche} niche.")
        if angle:
            ctx_parts.append(f"Design angle: {angle}.")
        if entity:
            ctx_parts.append(f"Target recipient: {entity}.")
        if ctx_parts:
            ctx_str = " ".join(ctx_parts)
            base = base.replace(
                f'Use the exact text: "{quote}".',
                f'Use the exact text: "{quote}". {ctx_str}',
            )
        return base

    # ── Private variants ─────────────────────────────────────────

    def _variant_concise(self, quote: str, style: dict, dc: dict) -> str:
        pt = dc.get("product_type", "mug")
        ctx = PRODUCT_CONTEXT.get(pt, PRODUCT_CONTEXT["mug"])
        sn = style.get("style_name", style.get("styleName", ""))
        ch = style.get("color_hints", style.get("colorHints", ""))
        fm = style.get("font_mood", style.get("fontMood", ""))
        bg = "transparent background" if dc.get("background") == "transparent-look" else "white background"
        mc = dc.get("max_color_count", 4)
        return (
            f'POD {ctx["surface"]} design. Text: "{quote}". '
            f'{sn} style. {ch}. {fm}. {bg}. '
            f'No mockup. Print-ready. Max {mc} colors.'
        )

    def _variant_creative(self, quote: str, style: dict, dc: dict) -> str:
        pt = dc.get("product_type", "mug")
        ctx = PRODUCT_CONTEXT.get(pt, PRODUCT_CONTEXT["mug"])
        vd = style.get("visual_direction", style.get("visualDirection", ""))
        fm = style.get("font_mood", style.get("fontMood", ""))
        lh = style.get("layout_hints", style.get("layoutHints", ""))
        ch = style.get("color_hints", style.get("colorHints", ""))
        ei = style.get("elements_to_include", style.get("elementsToInclude", ""))
        return (
            f'A beautifully designed standalone artwork for a {ctx["surface"]} '
            f'featuring the quote "{quote}". {vd}. '
            f'The typography is {fm} with {(lh or "centered").lower()}. '
            f'Color scheme: {ch}. Decorative elements: {ei}. '
            f'Clean, professional POD artwork on a white background. '
            f'No background scene, no text other than the quote.'
        )

    def _variant_badge(self, quote: str, style: dict, dc: dict) -> str:
        pt = dc.get("product_type", "mug")
        ctx = PRODUCT_CONTEXT.get(pt, PRODUCT_CONTEXT["mug"])
        lh = style.get("layout_hints", style.get("layoutHints", "circular"))
        ch = style.get("color_hints", style.get("colorHints", ""))
        fm = style.get("font_mood", style.get("fontMood", ""))
        vd = style.get("visual_direction", style.get("visualDirection", ""))
        ei = style.get("elements_to_include", style.get("elementsToInclude", ""))
        return (
            f'Create a badge or emblem-style artwork for a {ctx["surface"]}. '
            f'Center the text "{quote}" inside a {lh} composition. '
            f'Use {ch} color scheme with {fm} typography. '
            f'Style: {vd}. Include: {ei}. '
            f'White background, standalone artwork, no mockup, no scene. '
            f'Print-ready POD quality.'
        )
