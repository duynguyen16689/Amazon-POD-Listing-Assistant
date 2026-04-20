"""
BundleExporter — export a complete POD listing bundle to a named folder.

Output structure per bundle:
  /output/<entity>-<style>-<timestamp>/
    design.png          (optional, copied from detected image)
    quote.txt
    prompt.txt
    title.txt
    bullet-points.txt
    description.txt
    search-terms.txt
    meta.json
"""
import os
import json
import shutil
import hashlib
from datetime import datetime


class BundleExporter:
    """Export a complete POD listing bundle to a named folder."""

    def export(
        self,
        output_dir: str,
        entity: str,
        style_name: str,
        listing: dict,
        quote: str,
        prompt: str,
        meta: dict,
        image_path: str = None,
    ) -> str:
        """
        Export bundle.  `meta` is merged with auto-generated fields.

        Required keys in meta for full compliance:
            entity, niche, mode, product_type, angle, style_name, selected_quote,
            primary_keyword, selected_angles, tone
        """
        timestamp = datetime.now().strftime("%Y%m%d-%H%M%S")
        safe_entity = entity.lower().replace(" ", "-")
        safe_style = style_name.lower().replace(" ", "-")
        folder_name = f"{safe_entity}-{safe_style}-{timestamp}"
        bundle_path = os.path.join(output_dir, folder_name)
        os.makedirs(bundle_path, exist_ok=True)

        # ── Text files ─────────────────────────────────────────
        self._write(bundle_path, "title.txt", listing.get("title", ""))

        bullets = listing.get("bullet_points", [])
        bullets_text = "\n".join(bullets) if isinstance(bullets, list) else str(bullets)
        self._write(bundle_path, "bullet-points.txt", bullets_text)

        self._write(bundle_path, "description.txt", listing.get("description", ""))
        self._write(bundle_path, "search-terms.txt", listing.get("search_terms", ""))
        self._write(bundle_path, "quote.txt", quote)
        self._write(bundle_path, "prompt.txt", prompt)

        # ── meta.json (full spec-compliant) ────────────────────
        full_meta = {
            # Entity / context
            "entity": meta.get("entity", entity),
            "niche": meta.get("niche", ""),
            "mode": meta.get("mode", ""),
            "product_type": meta.get("product_type", ""),
            "style_name": meta.get("style_name", style_name),
            "angle": meta.get("angle", ""),
            "selected_angles": meta.get("selected_angles", []),
            "tone": meta.get("tone", ""),
            # Creative
            "selected_quote": meta.get("selected_quote", quote),
            "primary_keyword": meta.get("primary_keyword", ""),
            # Traceability
            "generated_timestamp": timestamp,
            "source_analysis_id": meta.get(
                "source_analysis_id",
                self._make_analysis_id(meta),
            ),
        }
        self._write(bundle_path, "meta.json", json.dumps(full_meta, indent=2, ensure_ascii=False))

        # ── Optional design image ───────────────────────────────
        if image_path and os.path.exists(image_path):
            ext = os.path.splitext(image_path)[1].lower() or ".png"
            dest = os.path.join(bundle_path, f"design{ext}")
            shutil.copy(image_path, dest)

        return bundle_path

    # ── Helpers ────────────────────────────────────────────────

    def _write(self, folder: str, filename: str, content: str):
        path = os.path.join(folder, filename)
        with open(path, "w", encoding="utf-8") as f:
            f.write(content if content else "")

    def _make_analysis_id(self, meta: dict) -> str:
        """Generate a short deterministic ID from analysis context."""
        key = f"{meta.get('niche','')}-{meta.get('mode','')}-{meta.get('product_type','')}"
        return hashlib.md5(key.encode()).hexdigest()[:8]
