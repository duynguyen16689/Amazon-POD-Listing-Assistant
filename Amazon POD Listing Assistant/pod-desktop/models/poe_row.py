from dataclasses import dataclass, field


@dataclass
class POERow:
    search_term: str = ""
    search_volume: float = 0.0
    conversion_rate: float = 0.0
    click_share: float = 0.0
    growth_rate: float = 0.0
    raw: dict = field(default_factory=dict)

    @classmethod
    def from_dict(cls, d: dict) -> "POERow":
        return cls(
            search_term=str(d.get("search_term", "")),
            search_volume=float(d.get("search_volume", 0) or 0),
            conversion_rate=float(d.get("conversion_rate", 0) or 0),
            click_share=float(d.get("click_share", 0) or 0),
            growth_rate=float(d.get("growth_rate", 0) or 0),
            raw=d,
        )
