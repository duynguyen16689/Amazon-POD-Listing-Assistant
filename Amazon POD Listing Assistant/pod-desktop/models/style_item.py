from dataclasses import dataclass, field


@dataclass
class StyleItem:
    style_name: str = ""
    visual_direction: str = ""
    layout_hints: str = ""
    color_hints: str = ""
    font_mood: str = ""
    elements_to_include: list[str] = field(default_factory=list)
    elements_to_avoid: list[str] = field(default_factory=list)
    best_fit_niches: list[str] = field(default_factory=list)

    @classmethod
    def from_dict(cls, d: dict) -> "StyleItem":
        return cls(
            style_name=d.get("style_name", ""),
            visual_direction=d.get("visual_direction", ""),
            layout_hints=d.get("layout_hints", ""),
            color_hints=d.get("color_hints", ""),
            font_mood=d.get("font_mood", ""),
            elements_to_include=d.get("elements_to_include", []),
            elements_to_avoid=d.get("elements_to_avoid", []),
            best_fit_niches=d.get("best_fit_niches", []),
        )

    def to_dict(self) -> dict:
        return {
            "style_name": self.style_name,
            "visual_direction": self.visual_direction,
            "layout_hints": self.layout_hints,
            "color_hints": self.color_hints,
            "font_mood": self.font_mood,
            "elements_to_include": self.elements_to_include,
            "elements_to_avoid": self.elements_to_avoid,
            "best_fit_niches": self.best_fit_niches,
        }
