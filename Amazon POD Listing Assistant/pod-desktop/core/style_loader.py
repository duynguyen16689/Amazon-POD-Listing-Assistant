import json


class StyleLoader:
    """Load style library from a JSON file."""

    def load(self, file_path: str) -> list[dict]:
        with open(file_path, "r", encoding="utf-8") as f:
            data = json.load(f)
        if not isinstance(data, list):
            raise ValueError("Style library must be a JSON array.")
        return data

    def get_names(self, styles: list[dict]) -> list[str]:
        return [s.get("style_name", "Unknown") for s in styles]

    def find_by_name(self, styles: list[dict], name: str) -> dict | None:
        for s in styles:
            if s.get("style_name") == name:
                return s
        return None
