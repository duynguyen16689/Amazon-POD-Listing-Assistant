from dataclasses import dataclass, field


@dataclass
class ListingBundle:
    entity: str = ""
    niche: str = ""
    angle: str = ""
    product_type: str = ""
    style_name: str = ""
    quote: str = ""
    prompt: str = ""
    title: str = ""
    bullet_points: list[str] = field(default_factory=list)
    description: str = ""
    search_terms: str = ""
    bundle_path: str = ""
    image_path: str = ""

    def to_listing_dict(self) -> dict:
        return {
            "title": self.title,
            "bullet_points": self.bullet_points,
            "description": self.description,
            "search_terms": self.search_terms,
        }

    def to_meta_dict(self) -> dict:
        return {
            "entity": self.entity,
            "niche": self.niche,
            "angle": self.angle,
            "product_type": self.product_type,
            "style_name": self.style_name,
        }
