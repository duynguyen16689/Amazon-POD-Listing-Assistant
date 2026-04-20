# SPEC — POD Listing Assistant — Desktop App (Python)

## 1. Mục tiêu

Xây dựng ứng dụng **POD Listing Assistant** dạng **desktop native bằng Python**.

Chạy trực tiếp trên máy tính, không cần browser, không cần server.

---

## 2. Stack công nghệ

### Framework GUI

```
PyQt6
```

- Hiện đại, mạnh, hỗ trợ dark theme tốt.
- Có Qt Designer để vẽ UI trực quan.
- Cộng đồng lớn, tài liệu đầy đủ.

### Các thư viện cần cài

```bash
pip install PyQt6
pip install qdarktheme          # Dark theme đẹp cho PyQt6
pip install pandas              # Đọc CSV/XLSX từ POE report
pip install openpyxl            # Hỗ trợ đọc file .xlsx
pip install openai              # Gọi AI để sinh quote, listing, prompt
pip install requests            # Gọi HTTP API nếu cần
pip install pyperclip           # Copy text vào clipboard
pip install pyinstaller         # Build ra file .exe hoặc .app
```

### File `requirements.txt`

```
PyQt6>=6.6.0
qdarktheme>=2.1.0
pandas>=2.1.0
openpyxl>=3.1.0
openai>=1.0.0
requests>=2.31.0
pyperclip>=1.8.2
pyinstaller>=6.0.0
```

---

## 3. Cấu trúc thư mục project

```
pod-listing-assistant/
├── main.py                         # Entry point
├── requirements.txt
├── config.json                     # API keys, cấu hình
├── assets/
│   └── icons/                      # Icon app
├── ui/
│   ├── main_window.py              # Cửa sổ chính
│   ├── step1_data_sources.py       # Step 1
│   ├── step2_setup.py              # Step 2
│   ├── step3_analysis.py           # Step 3
│   ├── step4_listing.py            # Step 4
│   ├── step5_batch_scale.py        # Step 5
│   ├── step6_design_bundle.py      # Step 6 (module mới)
│   └── step7_export.py             # Step 7
├── core/
│   ├── poe_parser.py               # Đọc và parse CSV/XLSX POE
│   ├── keyword_scorer.py           # Chấm điểm keyword
│   ├── keyword_mapper.py           # Map keyword vào từng field
│   ├── listing_generator.py        # Sinh title, bullets, description, search terms
│   ├── quote_generator.py          # Sinh quote text
│   ├── prompt_generator.py         # Sinh image prompt
│   ├── style_loader.py             # Đọc style library
│   ├── phrase_normalizer.py        # Fix lỗi "mug mug"
│   └── bundle_exporter.py          # Export bundle folder
├── models/
│   ├── poe_row.py                  # Data class cho từng dòng POE
│   ├── keyword_result.py           # Kết quả chấm điểm keyword
│   ├── listing_bundle.py           # Bundle folder data
│   └── style_item.py               # Style data
├── data/
│   └── style-library.json          # Style data mặc định
└── output/                         # Folder output mặc định
```

---

## 4. Entry point

### `main.py`

```python
import sys
import qdarktheme
from PyQt6.QtWidgets import QApplication
from ui.main_window import MainWindow

def main():
    app = QApplication(sys.argv)
    qdarktheme.setup_theme("dark")
    window = MainWindow()
    window.show()
    sys.exit(app.exec())

if __name__ == "__main__":
    main()
```

---

## 5. Main window

### `ui/main_window.py`

```python
from PyQt6.QtWidgets import (
    QMainWindow, QWidget, QHBoxLayout,
    QStackedWidget, QListWidget
)

class MainWindow(QMainWindow):
    def __init__(self):
        super().__init__()
        self.setWindowTitle("POD Listing Assistant")
        self.setMinimumSize(1200, 800)

        # Stepper sidebar + main panel
        central = QWidget()
        layout = QHBoxLayout(central)

        self.stepper = QListWidget()
        self.stepper.addItems([
            "1 · Data Sources",
            "2 · Setup",
            "3 · Analysis",
            "4 · Listing",
            "5 · Batch Scale",
            "6 · Design Bundle",
            "7 · Export",
        ])
        self.stepper.setFixedWidth(200)
        self.stepper.currentRowChanged.connect(self.switch_step)

        self.panels = QStackedWidget()
        # thêm các panel tương ứng

        layout.addWidget(self.stepper)
        layout.addWidget(self.panels)
        self.setCentralWidget(central)

    def switch_step(self, index):
        self.panels.setCurrentIndex(index)
```

---

## 6. Core modules

### 6.1. `core/poe_parser.py`

```python
import pandas as pd

class POEParser:
    def parse(self, file_path: str) -> list[dict]:
        if file_path.endswith(".xlsx"):
            df = pd.read_excel(file_path, engine="openpyxl")
        else:
            df = pd.read_csv(file_path)

        df.columns = [c.strip().lower().replace(" ", "_") for c in df.columns]
        return df.to_dict(orient="records")
```

### 6.2. `core/keyword_scorer.py`

Chấm điểm keyword theo thứ tự ưu tiên:

1. Relevance
2. Conversion
3. Click
4. Volume
5. Growth

```python
class KeywordScorer:
    def score(self, row: dict, mode: str, product_type: str) -> dict:
        relevance = self._score_relevance(row, mode, product_type)
        if relevance < 0.5:
            return None  # gate condition: loại nếu relevance không đạt

        return {
            "keyword": row.get("search_term"),
            "relevance": relevance,
            "conversion": self._normalize(row.get("conversion_rate", 0)),
            "click": self._normalize(row.get("click_share", 0)),
            "volume": self._normalize(row.get("search_volume", 0)),
            "growth": self._normalize(row.get("growth_rate", 0)),
            "kw_score": self._composite(relevance, row),
        }

    def _composite(self, relevance, row):
        w = {"conversion": 0.35, "click": 0.25, "volume": 0.2, "growth": 0.1}
        return (
            relevance * 0.1
            + self._normalize(row.get("conversion_rate", 0)) * w["conversion"]
            + self._normalize(row.get("click_share", 0)) * w["click"]
            + self._normalize(row.get("search_volume", 0)) * w["volume"]
            + self._normalize(row.get("growth_rate", 0)) * w["growth"]
        )

    def _normalize(self, value) -> float:
        try:
            return min(float(value) / 100.0, 1.0)
        except:
            return 0.0

    def _score_relevance(self, row, mode, product_type) -> float:
        keyword = str(row.get("search_term", "")).lower()
        score = 0.0
        if product_type.lower() in keyword:
            score += 0.5
        if mode == "job_title" and any(
            w in keyword for w in ["teacher", "nurse", "boss", "manager"]
        ):
            score += 0.5
        return min(score, 1.0)
```

### 6.3. `core/listing_generator.py`

```python
from openai import OpenAI

class ListingGenerator:
    def __init__(self, api_key: str):
        self.client = OpenAI(api_key=api_key)

    def generate(self, entity: str, niche: str, angle: str,
                 product_type: str, primary_keyword: str,
                 supporting_keywords: list[str], quote: str) -> dict:

        prompt = f"""
Generate an Amazon POD listing for a {product_type}.

Entity: {entity}
Niche: {niche}
Angle: {angle}
Primary Keyword: {primary_keyword}
Supporting Keywords: {", ".join(supporting_keywords)}
Quote on design: {quote}

Return JSON with keys: title, bullet_points (list of 5), description, search_terms.
Rules:
- title: include entity + primary keyword + occasion, max 200 chars
- bullet_points: 5 bullets, benefit-focused, match the angle
- description: 2-3 short paragraphs, storytelling style
- search_terms: max 250 bytes, no repeat from title, use synonym/modifier
"""
        response = self.client.chat.completions.create(
            model="gpt-5.4-mini",
            messages=[{"role": "user", "content": prompt}],
            response_format={"type": "json_object"},
        )
        import json
        return json.loads(response.choices[0].message.content)
```

### 6.4. `core/quote_generator.py`

```python
from openai import OpenAI

class QuoteGenerator:
    def __init__(self, api_key: str):
        self.client = OpenAI(api_key=api_key)

    def generate(self, entity: str, niche: str,
                 angle: str, product_type: str) -> list[str]:
        prompt = f"""
Generate 8 short quotes for a POD {product_type} design.

Entity: {entity}
Niche: {niche}
Angle: {angle}

Rules:
- max 12 words per quote
- natural, printable text
- match the angle ({angle})
- no keyword stuffing
- suitable for printing on a mug or shirt

Return JSON: {{ "quotes": ["...", "...", ...] }}
"""
        response = self.client.chat.completions.create(
            model="gpt-5.4-mini",
            messages=[{"role": "user", "content": prompt}],
            response_format={"type": "json_object"},
        )
        import json
        data = json.loads(response.choices[0].message.content)
        return data.get("quotes", [])
```

### 6.5. `core/prompt_generator.py`

```python
class PromptGenerator:
    def generate(self, quote: str, style: dict, product_type: str) -> str:
        return (
            f"Print-ready POD design for a {product_type}. "
            f'Main quote text: "{quote}". '
            f"Visual style: {style['visual_direction']}. "
            f"Layout: {style['layout_hints']}. "
            f"Colors: {style['color_hints']}. "
            f"Typography: {style['font_mood']}. "
            f"Include: {', '.join(style['elements_to_include'])}. "
            f"Avoid: {', '.join(style['elements_to_avoid'])}. "
            "No mockup, no scene, white or transparent background, "
            "high resolution, commercial POD print quality."
        )
```

### 6.6. `core/phrase_normalizer.py`

Fix lỗi `mug mug`.

```python
import re

class PhraseNormalizer:
    def normalize(self, phrase: str, product_token: str) -> str:
        phrase = phrase.lower().strip()
        phrase = re.sub(r"\s+", " ", phrase)
        phrase = self._remove_repeated_token(phrase, product_token)
        return phrase

    def _remove_repeated_token(self, phrase: str, token: str) -> str:
        pattern = rf"({re.escape(token)})(\s+{re.escape(token)})+"
        return re.sub(pattern, r"\1", phrase).strip()

    def dedupe(self, phrases: list[str], product_token: str) -> list[str]:
        seen = set()
        result = []
        for p in phrases:
            normalized = self.normalize(p, product_token)
            if normalized not in seen:
                seen.add(normalized)
                result.append(normalized)
        return result
```

### 6.7. `core/bundle_exporter.py`

```python
import os
import json
from datetime import datetime

class BundleExporter:
    def export(self, output_dir: str, entity: str, style_name: str,
               listing: dict, quote: str, prompt: str, meta: dict,
               image_path: str = None):

        timestamp = datetime.now().strftime("%Y%m%d-%H%M%S")
        folder_name = f"{entity.lower().replace(' ', '-')}-{style_name.lower().replace(' ', '-')}-{timestamp}"
        bundle_path = os.path.join(output_dir, folder_name)
        os.makedirs(bundle_path, exist_ok=True)

        self._write(bundle_path, "title.txt", listing["title"])
        self._write(bundle_path, "bullet-points.txt",
                    "\n".join(listing["bullet_points"]))
        self._write(bundle_path, "description.txt", listing["description"])
        self._write(bundle_path, "search-terms.txt", listing["search_terms"])
        self._write(bundle_path, "quote.txt", quote)
        self._write(bundle_path, "prompt.txt", prompt)
        self._write(bundle_path, "meta.json", json.dumps(meta, indent=2, ensure_ascii=False))

        if image_path and os.path.exists(image_path):
            import shutil
            shutil.copy(image_path, os.path.join(bundle_path, "design.png"))

        return bundle_path

    def _write(self, folder, filename, content):
        with open(os.path.join(folder, filename), "w", encoding="utf-8") as f:
            f.write(content)
```

---

## 7. Style Library

### Định dạng file `data/style-library.json`

```json
[
  {
    "style_name": "Vintage Distressed Typography",
    "visual_direction": "aged textured background, bold distressed sans-serif",
    "layout_hints": "centered, 2-line max quote",
    "color_hints": "warm brown, cream, rust orange",
    "font_mood": "bold retro",
    "elements_to_include": ["texture overlay", "badge frame"],
    "elements_to_avoid": ["glossy", "neon color", "photo"],
    "best_fit_niches": ["retirement", "profession pride", "birthday"]
  },
  {
    "style_name": "Minimal Clean Text",
    "visual_direction": "white background, modern sans-serif, clean spacing",
    "layout_hints": "center-aligned, minimal decoration",
    "color_hints": "black, gray, one accent color",
    "font_mood": "modern minimal",
    "elements_to_include": ["thin line divider"],
    "elements_to_avoid": ["busy background", "too many colors"],
    "best_fit_niches": ["name personalization", "appreciation", "office"]
  },
  {
    "style_name": "Bold Office Humor",
    "visual_direction": "solid dark background, large bold type, single accent color",
    "layout_hints": "top-heavy quote, small subtitle",
    "color_hints": "dark navy or charcoal, white text, yellow accent",
    "font_mood": "bold sans-serif, punchy",
    "elements_to_include": ["bold quote", "small icon"],
    "elements_to_avoid": ["script font", "floral"],
    "best_fit_niches": ["office humor", "boss", "work gift"]
  },
  {
    "style_name": "Script Appreciation Gift",
    "visual_direction": "elegant script on light background, soft watercolor accent",
    "layout_hints": "centered, flowing layout",
    "color_hints": "blush pink, gold, sage green",
    "font_mood": "elegant script with serif sub-text",
    "elements_to_include": ["floral accent", "light wash"],
    "elements_to_avoid": ["dark background", "grunge"],
    "best_fit_niches": ["appreciation", "thank you", "teacher gift"]
  }
]
```

---

## 8. Tích hợp Google Flow

App không tự generate ảnh. App chỉ sinh prompt chuẩn và hỗ trợ 2 phương án.

### Phương án A: Copy prompt vào clipboard

```python
import pyperclip
import webbrowser

def open_google_flow_with_prompt(prompt: str):
    pyperclip.copy(prompt)
    webbrowser.open("https://labs.google/flow")
    # App hiện popup: "Prompt đã copy vào clipboard. Paste vào Google Flow để tạo ảnh."
```

### Phương án B: Watch folder

App theo dõi một thư mục download.

Khi user download ảnh từ Google Flow về thư mục đó, app tự phát hiện và cho phép gán ảnh vào đúng bundle.

```python
from PyQt6.QtCore import QFileSystemWatcher

class ImageWatcher:
    def __init__(self, watch_folder: str, callback):
        self.watcher = QFileSystemWatcher()
        self.watcher.addPath(watch_folder)
        self.watcher.directoryChanged.connect(callback)
```

---

## 9. Bundle output structure

```
output/
  teacher-vintage-distressed-20260409-170000/
    design.png
    quote.txt
    prompt.txt
    title.txt
    bullet-points.txt
    description.txt
    search-terms.txt
    meta.json

  nurse-vintage-distressed-20260409-170001/
    design.png
    ...
```

---

## 10. Step 5 — Batch Scale

Nhập danh sách entity, app tạo nhiều bundle cùng lúc.

```python
entity_list = [
    "teacher", "nurse", "manager",
    "boss", "engineer", "accountant"
]

for entity in entity_list:
    quote = quote_generator.generate(entity, niche, angle, product_type)
    best_quote = quote[0]
    prompt = prompt_generator.generate(best_quote, style, product_type)
    listing = listing_generator.generate(entity, niche, angle,
                                         product_type, primary_kw,
                                         supporting_kws, best_quote)
    bundle_path = exporter.export(output_dir, entity, style["style_name"],
                                   listing, best_quote, prompt, meta)
```

---

## 11. Quy tắc listing

### Title

```
[Entity] [Primary Angle] [Product Type] [Occasion]
Ví dụ: Teacher Retirement Funny Coffee Mug Gift for Birthday
```

### Bullet points

- Bullet 1: PERFECT FOR [entity]
- Bullet 2: GREAT [occasion] GIFT
- Bullet 3: [ANGLE] DESIGN
- Bullet 4: QUALITY: kích thước, chất liệu, in ấn
- Bullet 5: SPEAKS TO IDENTITY

### Search terms

- không lặp keyword trong title,
- synonym, buyer-intent term còn sót,
- tối đa 250 bytes.

---

## 12. Build ra file thực thi

### Windows (.exe)

```bash
pyinstaller --onefile --windowed --name "POD Listing Assistant" main.py
```

Output: `dist/POD Listing Assistant.exe`

### macOS (.app)

```bash
pyinstaller --onefile --windowed --name "POD Listing Assistant" main.py
```

Output: `dist/POD Listing Assistant.app`

### Dùng spec file để tùy chỉnh thêm

```python
# pod_listing.spec
a = Analysis(
    ["main.py"],
    pathex=[],
    binaries=[],
    datas=[
        ("data/style-library.json", "data"),
        ("assets/icons", "assets/icons"),
    ],
    hiddenimports=["pandas", "openpyxl", "openai"],
)
```

---

## 13. config.json

```json
{
  "openai_api_key": "sk-...",
  "default_output_dir": "./output",
  "default_style_library": "./data/style-library.json",
  "image_watch_folder": "~/Downloads",
  "default_tone": "Balanced",
  "default_mode": "job_title",
  "default_product_type": "coffee_mug"
}
```

---

## 14. Acceptance criteria

1. App cài và chạy trên Windows/macOS bằng `.exe` hoặc `.app`.
2. Không cần browser, không cần server.
3. Đọc được CSV/XLSX POE report từ local disk.
4. Phân tích keyword và chấm điểm đúng logic.
5. Sinh được title, bullets, description, search terms.
6. Cho phép nạp `style library` qua file JSON.
7. Sinh quote text phù hợp với niche và angle.
8. Sinh image prompt chuẩn cho Google Flow.
9. Copy prompt sang clipboard và mở Google Flow trong browser.
10. Export mỗi entity thành 1 bundle folder đủ 8 file.
11. Batch scale cho cả job_title mode và name mode.
12. Không còn lỗi phrase trùng kiểu `mug mug`.
13. UI dark theme, stepper 7 bước.

---

## 15. Prompt cho developer

Build a Python desktop application called "POD Listing Assistant" using PyQt6.

Tech stack:
- Python 3.11+
- PyQt6 for GUI
- qdarktheme for dark UI
- pandas + openpyxl for CSV/XLSX parsing
- openai for listing and quote generation
- pyperclip for clipboard
- pyinstaller for building .exe and .app

Features:
- 7-step stepper flow: Data Sources, Setup, Analysis, Listing, Batch Scale, Design Bundle, Export
- Read POE CSV/XLSX from local disk
- Score and rank keywords by relevance, conversion, click, volume, growth
- Generate title, bullet points, description, search terms per entity
- Generate quotes and image prompts per style and angle
- Load style library from JSON file
- Copy image prompt to clipboard and open Google Flow in browser
- Watch a download folder for new images and attach to bundles
- Export each entity as a named bundle folder with 8 files
- Support batch scaling for job_title and name mode
- Fix duplicate phrases like "mug mug" before saving
- Build output: .exe for Windows, .app for macOS
