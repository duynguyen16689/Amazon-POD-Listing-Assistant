from dataclasses import dataclass


@dataclass
class KeywordResult:
    keyword: str
    relevance: float
    conversion: float
    click: float
    volume: float
    growth: float
    kw_score: float

    @classmethod
    def from_dict(cls, d: dict) -> "KeywordResult":
        return cls(
            keyword=d.get("keyword", ""),
            relevance=d.get("relevance", 0.0),
            conversion=d.get("conversion", 0.0),
            click=d.get("click", 0.0),
            volume=d.get("volume", 0.0),
            growth=d.get("growth", 0.0),
            kw_score=d.get("kw_score", 0.0),
        )
