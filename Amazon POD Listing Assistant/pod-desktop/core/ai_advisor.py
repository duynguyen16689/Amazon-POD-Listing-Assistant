"""
AI Advisor — Niche Insights via GPT

Port of web app's AiGenerator.analyzeNicheInsights()
Phân tích niche bằng GPT, trả về 3 nhận xét tiếng Việt:
  - demand:   Quy mô / sức mua thị trường
  - angle:    Angle đang dẫn đầu + gợi ý tiềm năng
  - warnings: Cảnh báo trademark, volume cao nhưng conv thấp
"""
from __future__ import annotations
import requests
import json


SYSTEM_PROMPT = """Bạn là chuyên gia phân tích dữ liệu thị trường Amazon cho sản phẩm Print-on-Demand (POD).
Nhiệm vụ của bạn là đọc số liệu từ khóa Amazon POE và đưa ra nhận xét NGẮN GỌN, THỰC TẾ bằng TIẾNG VIỆT.

Nguyên tắc:
- Trả lời hoàn toàn bằng tiếng Việt, ngắn gọn, đi thẳng vào vấn đề.
- Mỗi mục không quá 3 câu.
- Luôn trả về JSON hợp lệ với đúng 3 key được yêu cầu."""


def _build_user_prompt(scored_keywords: list[dict], product_type: str,
                       preferred_angles: list[str]) -> str:
    # Top 30 by volume
    by_volume = sorted(scored_keywords, key=lambda k: k.get("volume", 0), reverse=True)[:30]
    # Top 10 by conversion
    by_conv = [k for k in scored_keywords if k.get("conversion", 0) > 0]
    by_conv = sorted(by_conv, key=lambda k: k.get("conversion", 0), reverse=True)[:10]

    total_volume = sum(k.get("volume", 0) for k in scored_keywords)
    avg_conv = (
        sum(k.get("conversion", 0) for k in scored_keywords) / len(scored_keywords)
        if scored_keywords else 0
    )

    kw_summary = "\n".join(
        f"- \"{k['keyword']}\""
        f"  vol:{k.get('volume', 0):.3f}"
        f"  click:{k.get('click', 0):.3f}"
        f"  conv:{k.get('conversion', 0):.3f}"
        for k in by_volume
    )

    high_conv = ", ".join(
        f"\"{k['keyword']}\" (conv:{k.get('conversion', 0):.3f})"
        for k in by_conv[:5]
    ) or "(không có)"

    angles_text = ", ".join(preferred_angles) or "Chưa xác định"

    return f"""Phân tích dữ liệu ngách Amazon sau và đưa ra nhận xét JSON bằng tiếng Việt:

## Sản phẩm
- Loại: {product_type}
- Tổng từ khóa phân tích: {len(scored_keywords)}
- Tổng normalized volume: {total_volume:.3f}
- Conversion rate trung bình: {avg_conv:.3%}

## Top 30 từ khóa theo volume:
{kw_summary}

## Top từ khóa có conversion cao nhất:
{high_conv}

## Preferred Angles đang chọn:
{angles_text}

Hãy trả về một JSON với 3 khóa sau (viết bằng tiếng Việt):
{{
  "demand": "Nhận xét về quy mô và sức mua của thị trường này. Ngách cạnh tranh cao hay thấp? Khách đang tìm gì nhiều nhất?",
  "angle": "Đánh giá angle nào đang 'ăn' nhất và tại sao. AI có suggest angle tiềm năng nhưng ít cạnh tranh hơn không?",
  "warnings": "Cảnh báo về từ khóa dễ vi phạm trademark, volume cao nhưng conversion thấp, hoặc lời khuyên chiến lược ngắn nếu không có cảnh báo."
}}"""


def analyze_niche_insights(
    scored_keywords: list[dict],
    config: dict,
) -> dict:
    """
    Gọi GPT để phân tích niche insights.
    Trả về dict: {demand, angle, warnings}
    Raise Exception nếu thất bại.
    """
    api_key  = config.get("openai_api_key", "").strip()
    base_url = config.get("openai_base_url", "https://api.openai.com/v1").strip()
    model    = config.get("openai_model", "gpt-4o-mini").strip()
    product_type    = config.get("default_product_type", "coffee_mug").replace("_", " ")
    preferred_angles = config.get("default_angles", [])

    if not api_key:
        raise ValueError("Chưa có API Key. Vào Step 2 → Setup để nhập OpenAI API Key.")

    user_prompt = _build_user_prompt(scored_keywords, product_type, preferred_angles)

    url     = f"{base_url.rstrip('/')}/chat/completions"
    headers = {
        "Authorization": f"Bearer {api_key}",
        "Content-Type":  "application/json",
    }
    body = {
        "model":    model,
        "messages": [
            {"role": "system", "content": SYSTEM_PROMPT},
            {"role": "user",   "content": user_prompt},
        ],
    }

    resp = requests.post(url, headers=headers, json=body, timeout=60)

    if not resp.ok:
        try:
            err = resp.json().get("error", {}).get("message", resp.text)
        except Exception:
            err = resp.text
        raise RuntimeError(f"GPT API error {resp.status_code}: {err}")

    payload = resp.json()
    content = payload["choices"][0]["message"]["content"]

    # Parse JSON from response (handle markdown code blocks)
    text = content.strip()
    if text.startswith("```"):
        text = text.split("```")[1]
        if text.startswith("json"):
            text = text[4:]
    text = text.strip()

    try:
        result = json.loads(text)
    except json.JSONDecodeError:
        # Try to extract JSON object
        import re
        match = re.search(r"\{.*\}", text, re.DOTALL)
        if match:
            result = json.loads(match.group(0))
        else:
            raise RuntimeError(f"Không parse được JSON từ GPT. Preview: {text[:300]}")

    return {
        "demand":   result.get("demand",   "Không có nhận xét về nhu cầu."),
        "angle":    result.get("angle",    "Không có nhận xét về angle."),
        "warnings": result.get("warnings", "Không có cảnh báo đặc biệt."),
    }
