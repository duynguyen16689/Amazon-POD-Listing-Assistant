# FINAL SPEC — POD Listing Assistant Desktop (Python)

## 1. Mục tiêu

Tài liệu này là bản **hoàn chỉnh cuối cùng** để xây dựng lại ứng dụng **POD Listing Assistant** dưới dạng **desktop app bằng Python**, đồng thời giữ đúng logic vận hành của app web hiện tại.

Mục tiêu là:

- Giữ nguyên flow phân tích keyword và listing như app web.
- Giữ nguyên cách nạp dữ liệu từ **2 Google Sheets links**.
- Giữ nguyên mode `job_title` và `name`.
- Giữ nguyên logic phân tích keyword từ POE.
- Bổ sung module tạo **quote + design prompt + bundle export**.
- Cho phép scale hàng loạt theo entity list để phục vụ nhiều Amazon seller accounts mỗi tuần.

---

## 2. Nguyên tắc quan trọng

### 2.0. Parity là bắt buộc

Nguyên tắc cao nhất của spec này là: **desktop phải giống app web về logic**.

Nếu phát hiện bất kỳ điểm nào desktop ít chức năng hơn web mà không có chỉ đạo thay đổi chính thức, thì phải coi đó là bug/spec mismatch và sửa lại theo web.


### 2.1. Không đổi bản chất logic của app web

Bản desktop Python này **không phải** một app mới với logic mới.

Đây là bản desktop hóa của app web hiện tại.

Điều đó có nghĩa là các logic sau phải được giữ nguyên:

- Stepper flow tổng thể.
- Cách load dữ liệu từ **2 Google Sheets**.
- Logic `Name Mode` và `Job Title Mode`.
- Logic chấm điểm keyword.
- Logic map keyword vào title, bullet points, description, search terms.
- Logic preferred angles.
- Logic batch scale.
- Logic fix phrase duplication như `mug mug`.

### 2.2. Chỉ thay đổi môi trường chạy

Cái thay đổi là:

- từ web app sang desktop app,
- từ browser workflow sang local desktop workflow,
- từ download/export trên web sang ghi file thẳng vào folder trên máy.

Phần logic nghiệp vụ cốt lõi phải giữ nguyên.

---

## 3. Nền tảng desktop

### 3.1. Ngôn ngữ và framework

Ứng dụng phải được xây bằng:

- Python 3.11+
- PyQt6
- qdarktheme
- pandas
- openpyxl
- gspread / Google Sheets API
- OpenAI API
- pyperclip
- requests
- pyinstaller

### 3.2. Vì sao dùng Python

Lý do chọn Python:

- phù hợp làm desktop tool nội bộ,
- dễ thao tác file, folder, CSV/XLSX, JSON,
- dễ tích hợp Google Sheets,
- dễ build pipeline generate text và export bundle,
- thuận tiện cho automation sau này.

---

## 4. Data Sources phải giống app web

### 4.1. Rule parity bắt buộc

Step 1 của app desktop phải **giống logic của app web**, không được rút gọn chức năng nếu chưa có yêu cầu chính thức.

Nếu app web đang dùng Google Sheets làm nguồn chính và có thể thêm sheet link, thì desktop cũng phải làm đúng như vậy.

### 4.2. Nguồn chính là Google Sheets links

Flow chính của desktop phải là:

- nhập Google Sheets links,
- load tabs của từng sheet,
- chọn tab cần dùng,
- fetch dữ liệu,
- preview dữ liệu,
- hợp nhất dữ liệu trước khi phân tích nếu cần.

### 4.3. UI Step 1 phải hỗ trợ danh sách sheet động

Không hard-code chỉ 2 input cố định nếu app web có chức năng thêm sheet.

UI Step 1 phải có:

- danh sách `Google Sheet Source Cards`,
- nút `+ Thêm Google Sheet`,
- nút `Xóa sheet`,
- nút `Load Tabs`,
- nút `Fetch`,
- nút `Refresh`,
- khu `Preview`.

### 4.4. Hai sheet đầu là primary, sheet thêm là optional

Nếu business rule hiện tại đang xoay quanh 2 sheet chính, có thể giữ:

- Sheet 1 = primary
- Sheet 2 = primary

Nhưng desktop vẫn phải cho phép thêm sheet sources mới nếu app web đang hỗ trợ.

### 4.5. Cách đọc Google Sheets

#### Trường hợp public sheet

Nếu sheet được public hoặc publish, app có thể đọc trực tiếp theo link export CSV của từng tab:

```text
https://docs.google.com/spreadsheets/d/SPREADSHEET_ID/export?format=csv&gid=SHEET_ID
```

App phải tự parse:

- `spreadsheet_id`
- `gid`

rồi convert sang link export CSV tương ứng.

#### Trường hợp private sheet

Nếu sheet private, app phải hỗ trợ:

- gspread,
- Google Sheets API,
- service account hoặc OAuth.

### 4.6. CSV/XLSX chỉ là fallback

App vẫn nên hỗ trợ import local CSV/XLSX, nhưng chỉ như phương án phụ khi:

- Google Sheet lỗi,
- user cần chạy offline,
- hoặc cần debug dữ liệu cục bộ.

Tuyệt đối không biến CSV/XLSX thành flow chính nếu app web không dùng như vậy.

### 4.7. Data structure cho Google Sheets sources

Desktop app nên dùng cấu trúc nguồn dữ liệu động như sau:

```python
google_sheet_sources = [
    {
        "url": "",
        "tabs": [],
        "selected_tabs": [],
        "status": "idle",
        "row_count": 0,
        "error": None,
    }
]
```

Các action chính cần có:

- `add_google_sheet_source()`
- `remove_google_sheet_source(index)`
- `load_tabs(index)`
- `fetch_sheet_data(index)`
- `merge_selected_sources()`

---

## 5. Stepper flow

Ứng dụng desktop phải giữ stepper logic tương ứng với app web, đồng thời thêm phần bundle generator.

### Flow chính

1. Data Sources
2. Setup
3. Analysis
4. Listing
5. Batch Scale
6. Export

### Module mới

Thêm một module mới theo dạng panel hoặc tab nâng cao:

- `Design Bundle Generator`

Module này có thể nằm trong Step 4, Step 5 hoặc như một step riêng tùy UI final.

Nếu muốn rõ ràng hơn cho desktop app, có thể dùng flow 7 bước:

1. Data Sources
2. Setup
3. Analysis
4. Listing
5. Batch Scale
6. Design Bundle
7. Export

---

## 6. Setup logic

### 6.1. Product type

Phải giữ các loại product như app hiện tại:

- Coffee Mug
- T-Shirt
- Poster
- Blanket

### 6.2. Mode

Phải giữ đúng mode data như app hiện tại:

- `job_title`
- `name`

### 6.3. Rule Step 1 -> Step 5

Đây là rule bắt buộc đã chốt trước đó:

```text
If selectedMode = job_title -> Step 5 input = Job Title List
If selectedMode = name -> Step 5 input = Name List
```

### 6.4. Data architecture trung tính

Không hard-code theo job title.

Dùng cấu trúc trung tính:

```python
selected_mode = 'job_title' | 'name'
batch_input_type = selected_mode
batch_entities = []
```

---

## 7. Preferred Angles

Phải giữ phần Preferred Angles và dùng tiếng Việt cho viewer dễ hiểu.

### Label chính

- `Preferred Angles (optional)` -> `Góc triển khai ưu tiên (không bắt buộc)`
- Helper text: `Gợi ý hướng nội dung cho AI. Nếu không chọn, hệ thống sẽ tự suy ra từ dữ liệu.`

### Các angle cần có

- `Funny / Humor` -> `Hài hước / Vui nhộn`
- `Sarcastic / Witty` -> `Mỉa nhẹ / Châm biếm thông minh`
- `Cute / Sweet` -> `Dễ thương / Ngọt ngào`
- `Appreciation / Thank You` -> `Tri ân / Cảm ơn`
- `Profession Pride` -> `Tự hào nghề nghiệp`
- `Office / Work Humor` -> `Hài hước công sở`
- `Motivational / Inspirational` -> `Truyền động lực / Truyền cảm hứng`
- `Gift / Gifting` -> `Quà tặng / Tặng quà`
- `Minimal / Clean` -> `Tối giản / Gọn sạch`
- `Family / Relationship` -> `Gia đình / Mối quan hệ`

### Tone of Voice

- `Balanced` -> `Cân bằng`
- `Playful` -> `Vui vẻ`
- `Warm` -> `Ấm áp`
- `Professional` -> `Chuyên nghiệp`
- `Bold` -> `Mạnh / nổi bật`

---

## 8. Analysis logic

### 8.1. Keyword Intelligence

Giữ nguyên logic phân tích keyword như app web.

### 8.2. Priority Guide

Thứ tự ưu tiên đã chốt là:

1. Relevance
2. Conversion
3. Click
4. Volume
5. Growth

Giải thích tiếng Việt:

1. `Độ liên quan` — Phải khớp product type và mode; đây là điều kiện lọc đầu tiên.
2. `Chuyển đổi` — Tín hiệu mua mạnh nhất trong dữ liệu POE.
3. `Click` — Cho biết từ khóa thu hút click tốt đến đâu.
4. `Volume` — Thể hiện quy mô nhu cầu, nhưng volume cao chưa chắc là từ khóa tốt nhất.
5. `Tăng trưởng` — Tín hiệu xu hướng, nên dùng như chỉ số phụ.

### 8.3. Metric Legend

Phải tách rõ 2 nhóm:

#### Chỉ số gốc từ POE

- Search Volume -> Lượng tìm kiếm
- Click Share -> Tỷ lệ click
- Conversion Rate -> Tỷ lệ chuyển đổi
- Growth Rate -> Tốc độ tăng trưởng

#### Điểm nội bộ của app

- Relevance -> Độ liên quan
- KW Score -> Điểm từ khóa
- Niche Score -> Điểm ngách
- Trend Score -> Điểm xu hướng

### 8.4. Note bắt buộc

Phải hiển thị rõ:

```text
Lưu ý: các chỉ số như Relevance, KW Score, Niche Score, Trend Score là điểm nội bộ do ứng dụng tính toán để hỗ trợ xếp hạng, không phải điểm gốc từ Amazon.
```

---

## 9. Amazon Research Output

Phải có panel `Amazon Research Output` sau Step 3 để biến kết quả phân tích thành hành động nghiên cứu Amazon.

### Mục đích

Panel này dùng để:

- gợi ý search phrase,
- gợi ý góc nên soi,
- gợi ý lý do nên kiểm tra,
- và cho phép user lưu candidate vào queue.

### Rule quan trọng đã chốt lại

Để **tìm mẫu và quote dễ hơn**, primary search không nên là phrase dài cứng.

Primary search nên theo hướng:

```text
entity + product
```

Ví dụ:

- `teacher mug`
- `nurse mug`
- `emma mug`
- `custom name mug`

Sau đó mới mở rộng bằng secondary phrases.

### Secondary phrases để làm gì

Secondary phrases dùng để:

- mở rộng biến thể search,
- soi buyer intent,
- nhìn thêm angle như funny, gift, appreciation, retirement,
- copy nhanh các cụm đáng nghiên cứu.

### Rule search phrase đúng

Ví dụ với niche retirement mugs và entity teacher:

- đúng: `teacher retirement mug`
- đúng: `teacher retirement coffee mug`
- đúng: `retired teacher mug`
- không dùng: `teacher retirements mugs`

### Search phrase generation rule

- Job title / name chỉ là **entity**.
- Product là **search anchor**.
- Occasion / angle là **modifier**.

Công thức nên ưu tiên:

```text
entity + product
entity + occasion + product
entity + angle + product
entity + gift + product
```

---

## 10. Spy Queue

Phải có `Spy Queue` để lưu các candidate đáng nghiên cứu sâu hơn.

### Mục đích

Spy Queue là nơi:

- lưu keyword/phrase đáng chú ý,
- gom các candidate cần soi tiếp trên Amazon,
- tránh user phải nhớ thủ công,
- tạo một hàng chờ nghiên cứu trước khi sang listing.

### Trường dữ liệu

- keyword chính
- phrase đã chọn
- angle
- priority
- note thủ công
- trạng thái

### Trạng thái

- Chưa xem
- Đang soi
- Đáng thử
- Bỏ qua

### Actions

- thêm note
- đổi trạng thái
- xóa khỏi queue
- gửi sang Step 4 Listing

### Label gợi ý dễ hiểu hơn

Có thể đổi:

- `Từ khóa phụ` -> `Cụm tìm kiếm gợi ý`
- `Thêm vào Queue` -> `Lưu vào danh sách nghiên cứu`

---

## 11. Duplicate detection

Badge `Duplicate` trong khu research/listing phải được hiểu là cảnh báo nội bộ rằng các listing có nội dung quá giống nhau.

### App cần làm gì

- so sánh title,
- so sánh bullets,
- so sánh description,
- so sánh backend terms nếu có,
- và cảnh báo nếu similarity vượt ngưỡng.

### Ý nghĩa

Đây là tín hiệu để user biết seller ngoài thị trường có thể đang:

- test nhiều biến thể gần giống,
- tạo nhiều listing gần duplicate,
- hoặc chiếm nhiều vị trí search.

App desktop nên giữ cơ chế đánh dấu duplicate này trong khu research/review nếu đã có trên web.

---

## 12. Listing generation logic

### 12.0. Model cho listing text

- `gpt-5.4-mini` là model dùng để generate title, quote, và các phần text generation chính.
- Riêng title chỉ generate **1 version duy nhất**.

### 12.1. Giữ nguyên keyword mapping

App hiện tại đã có kết quả phân tích keyword nào dùng cho:

- title,
- bullet points,
- description,
- search terms.

Bản desktop phải giữ nguyên logic này.

### 12.2. Không để quote phá keyword strategy

Đây là điểm rất quan trọng.

- Keyword map từ POE quyết định SEO structure.
- Quote/design quyết định creative angle.
- Entity quyết định biến thể scale.

Nghĩa là:

- title phải bám vào primary keyword,
- bullets và description có thể thay theo angle của quote,
- search terms phải chứa các biến thể còn thiếu nhưng không phá cấu trúc SEO.

### 12.3. Rule theo field

#### Title

Ưu tiên:

1. primary keyword
2. entity hoặc placeholder
3. product type
4. occasion hoặc angle nếu còn chỗ

Pattern tham khảo:

```text
[Entity/Placeholder] [Primary Angle] [Product Type] [Occasion]
```

Rule generate:

- `gpt-5.4-mini` chỉ generate **1 version title duy nhất**.
- Không cần `Draft 1 / Draft 2 / Draft 3` trong desktop app.
- Deterministic layer phải chốt keyword strategy trước, sau đó model chỉ viết lại thành 1 title tối ưu.

#### Bullet points

Bullets phải bám vào:

- đối tượng nhận quà,
- ngữ cảnh sử dụng,
- angle của quote/design,
- chất lượng và product facts,
- identity của người nhận.

#### Description

Description nên mô tả:

- sản phẩm dành cho ai,
- vì sao quote/design phù hợp,
- ngữ cảnh quà tặng,
- product context.

#### Search terms

Search terms chỉ nên chứa:

- synonym,
- alternate phrasing,
- modifier còn sót,
- buyer-intent terms chưa dùng.

Không copy nguyên title sang search terms.

---

## 13. Design Bundle Generator

Đây là module mới cần thêm vào desktop app.

### 13.1. Input

- selectedMode
- selectedProductType
- selectedNiche
- poeKeywordMap
- preferredAngles
- styleLibrary
- entityList
- templateFamily
- toneOfVoice

### 13.2. Output mỗi bundle

- design.png
- quote.txt
- prompt.txt
- title.txt
- bullet-points.txt
- description.txt
- search-terms.txt
- meta.json

### 13.3. Mục tiêu

Từ một kết quả phân tích POE, app phải có thể:

- sinh quote text,
- sinh prompt tạo thiết kế,
- generate listing text phù hợp với quote/design,
- và lưu tất cả vào cùng một folder.

---

## 14. Style Library

App phải cho user nạp `style library`.

### Mỗi style nên có

- styleName
- visualDirection
- layoutHints
- colorHints
- fontMood
- elementsToInclude
- elementsToAvoid
- bestFitNiches

### Rule random style

Style có thể random, nhưng phải là **random có kiểm soát**.

Nghĩa là:

- random trong whitelist,
- random trong nhóm style phù hợp niche,
- hoặc user khóa 1 style cố định.

Không random tự do theo kiểu style đẹp nhưng sai ngữ cảnh.

---

## 15. Quote generation

### Model dùng để generate quote

Quote text phải do `gpt-5.4-mini` generate trực tiếp.

Không dùng quote library hardcoded làm nguồn chính.

Quote library nội bộ chỉ có thể đóng vai trò:

- tham khảo,
- fallback,
- hoặc nguồn QA/check trùng nếu cần.

### Input cho quote engine

- niche
- entity hoặc placeholder
- product type
- angle
- tone
- style family
- mode hiện tại (`template-first` hoặc `entity-specific`)
- recipient context nếu có

### Output

- 1 quote chính, hoặc một quote template chính trong template-first mode
- metadata giải thích angle / style / mode nếu cần

### Rule bắt buộc

Quote phải:

- ngắn vừa đủ cho POD,
- tự nhiên,
- đúng context niche,
- không nhồi keyword,
- không quá dài,
- phù hợp in trên mug/shirt/poster,
- không phá keyword strategy đã được chốt ở deterministic layer.

### Rule theo mode

#### Template-first mode

Quote phải ưu tiên placeholder-friendly và reusable.

Ví dụ hướng đúng:

- `Best {Your JobTitle} Ever`
- `Customized for {Your Name}`

#### Entity-specific mode

Quote có thể cụ thể hơn theo entity thật, nhưng vẫn phải bám niche và angle đã chọn.

---

## 15.1. Template-first creative rule

Khi mục tiêu là scale lớn, quote và title phải hỗ trợ placeholder/template-first workflow để tránh bị khóa cứng theo một entity đầu vào cụ thể.

Điều này đặc biệt quan trọng khi cần tạo 10–100 bundles rồi mới inject entity thật ở phase sau.

## 16. Prompt text-to-image generation

Prompt phải là **POD design prompt**, không phải prompt minh họa chung chung.

### Prompt cần có

- product context,
- selected quote,
- visual style,
- typography direction,
- layout direction,
- color direction,
- background requirement,
- print-ready requirement,
- negative constraints.

### Ví dụ cấu trúc

```text
Create a print-ready POD design for a coffee mug. Main quote: "...". Style: vintage distressed typography. Clean centered layout, high readability, 2–3 colors, transparent background look, commercial POD style, no mockup, no scene, no extra text beyond the main quote.
```

---

## 17. Google Flow integration

App không nhất thiết phải generate ảnh nội bộ.

Flow đúng là:

1. app sinh prompt,
2. app copy prompt sang clipboard,
3. app mở Google Flow,
4. user paste prompt vào Google Flow,
5. user download ảnh,
6. app nhận ảnh vào bundle.

### Phương án hỗ trợ

- Copy prompt vào clipboard.
- Mở Google Flow trên browser.
- Theo dõi thư mục download để tự nhận ảnh.
- Nếu sau này có API phù hợp thì có thể tích hợp sâu hơn.

---

## 18. Batch scale logic

### Công thức scale phù hợp

Giải pháp đã chốt là:

```text
1 niche -> 1 keyword map -> 1–3 master concepts -> N entities -> N bundle folders
```

### Ý nghĩa

Không nên tạo mọi thứ hoàn toàn freeform cho từng account.

Nên dùng:

- keyword strategy từ POE,
- 1–3 concept gốc,
- rồi scale theo danh sách job title hoặc name.

### Với job_title mode

App thay:

- entity trong title,
- entity trong bullets,
- entity trong search terms,
- entity trong quote nếu hợp lý,
- entity trong prompt nếu artwork cần personalization.

### Với name mode

App thay:

- name trong title,
- name trong bullets,
- name trong search terms,
- name trong quote nếu là personalized design,
- name trong prompt nếu ảnh cần render tên riêng.

---

## 19. Phrase normalization và bug `mug mug`

Fix này là bắt buộc và phải giữ ở generator layer.

### Rule fix

Trước khi render hoặc lưu phrase:

1. normalize lowercase và whitespace
2. kiểm tra token sản phẩm đã có chưa
3. remove repeated bigram như `mug mug`, `shirt shirt`
4. dedupe phrase gần giống nhau trong cùng bundle/card

### Hàm nên có

- normalizeSearchPhrase()
- removeRepeatedProductToken()
- dedupeSecondaryPhrases()

### Lưu ý

Không chỉ sửa text hiển thị ở UI.

Phải sửa từ generator layer trước khi lưu/export.

---

## 20. Desktop UI

### Dark theme

Giữ dark theme như app web hiện tại.

### Bố cục

- Sidebar trái: stepper navigation.
- Main panel: nội dung từng step.
- Bottom status bar: trạng thái, progress, folder path nếu cần.

### Các panel chính

- Data Sources
- Setup
- Analysis
- Listing
- Batch Scale
- Design Bundle Generator
- Export

---

## 21. Cấu trúc project Python

```text
pod-listing-assistant/
├── main.py
├── requirements.txt
├── config.json
├── assets/
├── ui/
│   ├── main_window.py
│   ├── step1_data_sources.py
│   ├── step2_setup.py
│   ├── step3_analysis.py
│   ├── step4_listing.py
│   ├── step5_batch_scale.py
│   ├── step6_design_bundle.py
│   └── step7_export.py
├── core/
│   ├── google_sheets_loader.py
│   ├── poe_parser.py
│   ├── keyword_scorer.py
│   ├── keyword_mapper.py
│   ├── listing_generator.py
│   ├── quote_generator.py
│   ├── prompt_generator.py
│   ├── style_loader.py
│   ├── phrase_normalizer.py
│   └── bundle_exporter.py
├── models/
├── data/
│   └── style-library.json
└── output/
```

---

## 22. AI model

### Model thống nhất

Toàn bộ phần generate text trong app phải dùng:

```text
gpt-5.4-mini
```

### Áp dụng cho

- AI keyword advisor nếu có
- quote generation
- listing generation
- prompt generation nếu có AI hỗ trợ

Không dùng lại `gpt-4o-mini` trong spec final này.

---

## 23. Bundle folder output

Mỗi entity/concept phải export ra 1 folder riêng.

### Cấu trúc chuẩn

```text
/output/
  /teacher-retirement-mug-vintage-001/
    design.png
    quote.txt
    prompt.txt
    title.txt
    bullet-points.txt
    description.txt
    search-terms.txt
    meta.json
```

### meta.json nên có

- niche
- entity
- mode
- product type
- style
- angle
- selected quote
- primary keyword
- generated timestamp
- source analysis id

---

## 24. QA và guardrails

### Quote QA

- loại quote quá dài,
- loại quote nghe gượng,
- loại quote lạc niche,
- loại quote quá giống nhau.

### Listing QA

- title không quá dài,
- không nhồi keyword,
- bullets rõ nghĩa,
- search terms không lặp title quá mức,
- description không lệch angle.

### Design QA

- prompt rõ ràng,
- text render hợp lý,
- style đúng whitelist,
- output phù hợp in POD.

### Duplicate QA

- cảnh báo bundle gần giống nhau,
- cảnh báo quote/design/title trùng quá mức,
- hỗ trợ dedupe trước export.

---

## 25. Build và distribution

### Build

Dùng PyInstaller để build:

- Windows -> `.exe`
- macOS -> `.app`

### Yêu cầu

App phải chạy native trên desktop, không cần browser để chạy app chính.

Browser chỉ dùng như công cụ phụ khi mở Google Flow.

---

## 26. Acceptance criteria cuối cùng

Bản final được coi là đạt khi:

1. App được xây bằng Python + PyQt6.
2. App chạy native trên desktop, không phải web app.
3. Desktop app giữ đúng business logic của app web, không tự ý rút gọn flow.
4. Step 1 dùng Google Sheets làm nguồn dữ liệu chính.
5. Step 1 giữ parity với app web ở phần Data Sources.
6. User có thể nhập 2 Google Sheets links chính.
7. User có thể thêm Google Sheet source mới nếu app web có hỗ trợ.
8. User có thể load tabs, chọn tabs, fetch và preview dữ liệu theo từng sheet source.
9. CSV/XLSX local chỉ là fallback.
10. Step 5 đổi đúng theo mode đã chọn (`Job Title List` hoặc `Name List`).
11. Setup và Analysis dùng tiếng Việt cho viewer dễ hiểu ở các phần chính.
12. Giữ đúng thứ tự chấm keyword: Relevance > Conversion > Click > Volume > Growth.
13. Phân biệt rõ raw POE metrics và internal app scores.
14. Có panel `Amazon Research Output`.
15. Có `Spy Queue` để lưu candidate nghiên cứu.
16. Primary research search nên theo logic `entity + product`.
17. Có secondary phrases để mở rộng research.
18. Có badge/cơ chế cảnh báo duplicate.
19. Có module `Design Bundle Generator`.
20. Có thể nạp `style library`.
21. Có thể generate quote text theo niche + angle + style.
22. Có thể generate prompt text-to-image chuẩn POD.
23. Có thể dùng Google Flow qua clipboard/browser/download workflow.
24. Có thể scale hàng loạt theo job title hoặc name.
25. Có thể export mỗi bundle thành 1 folder riêng với đầy đủ file.
26. Generator không còn lỗi phrase trùng kiểu `mug mug`.
27. Toàn bộ AI text generation dùng `gpt-5.4-mini`.

## 27. Prompt final cho developer

Build a Python desktop application called `POD Listing Assistant` using PyQt6 and keep the existing web-app business logic intact.

Core requirements:

- This is a desktop port of the current web app, not a new product with a new logic.
- Keep the original workflow and business logic already defined in the web app.
- Use Google Sheets as the primary data source in Step 1, matching the existing web app behavior exactly.
- Support two primary Google Sheets inputs and also allow adding more Google Sheet sources if the web app supports that flow.
- For each Google Sheet source, support URL input, load tabs, tab selection, fetch, refresh, and preview.
- Support CSV/XLSX local import only as a fallback.
- Keep the current mode logic: `job_title` and `name`.
- Make Step 5 depend on the selected mode: `Job Title List` for `job_title`, `Name List` for `name`.
- Keep keyword scoring priority: Relevance, Conversion, Click, Volume, Growth.
- Keep the distinction between raw POE metrics and internal app scores.
- Keep Preferred Angles and Vietnamese UI labels for major viewer-facing sections.
- Add `Amazon Research Output` after Analysis.
- Add `Spy Queue` for saving research candidates.
- Use `entity + product` as the primary Amazon research search pattern.
- Keep secondary phrases for expansion research.
- Preserve duplicate detection and duplicate warnings.
- Add a `Design Bundle Generator` module.
- Allow loading a `style library` from JSON.
- Generate quote text, design prompt, title, bullet points, description, and search terms.
- Use `gpt-5.4-mini` for all AI text generation tasks.
- Support Google Flow integration via clipboard + browser + optional download-folder watch.
- Export one folder per bundle containing: design.png, quote.txt, prompt.txt, title.txt, bullet-points.txt, description.txt, search-terms.txt, meta.json.
- Fix generator duplication bugs like `mug mug` at the generator layer before render/export.
- Build distributable desktop output for Windows and macOS.
