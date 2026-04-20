# FINAL SPEC — Bulk POD Bundle Generator cho POD Listing Assistant

## 1. Mục tiêu

Tài liệu này mô tả một module mới cần thêm vào **ứng dụng hiện tại** để phục vụ quy trình sản xuất listing POD quy mô lớn.

Mục tiêu kinh doanh:

- Phục vụ nhiều Amazon seller accounts mỗi tuần.
- Tạo **1 mẫu gốc** cho mỗi concept, sau đó scale ra nhiều biến thể theo `job title` hoặc `name`.
- Với mỗi kết quả phân tích từ báo cáo POE, app phải generate ra:
  - quote text,
  - prompt tạo thiết kế,
  - title,
  - bullet points,
  - description,
  - search terms,
  - và lưu toàn bộ vào **cùng một folder**.

---

## 2. Nguyên tắc triển khai

Đây là **nâng cấp trên app cũ**, không phải làm app mới.

Stepper cũ vẫn giữ nguyên:

1. Data Sources
2. Setup
3. Analysis
4. Listing
5. Batch Scale
6. Export

Module mới nên được gắn như một nhánh nâng cao sau Step 3 hoặc trong Step 4/5.

---

## 3. Bài toán cần giải

Hiện tại app đã có khả năng:

- đọc data từ report POE,
- phân tích keyword,
- xác định keyword phù hợp cho title, bullets, description, search terms,
- scale theo `job title` hoặc `name`.

Nhưng app chưa có khả năng hoàn chỉnh để tạo ra **design bundle** cho quy trình POD sản xuất hàng loạt.

Cần bổ sung khả năng:

- nhận `style data` do người dùng cung cấp,
- generate quote text phù hợp với niche,
- generate prompt text-to-image,
- gửi prompt sang hệ thống tạo ảnh,
- tải ảnh về,
- lưu ảnh cùng bộ file listing text trong một folder.

---

## 4. Giải pháp phù hợp nhất

### Không dùng fully freeform generation

Không nên để mỗi quote tự generate toàn bộ listing từ đầu một cách tự do.

### Nên dùng template-driven generation

Giải pháp đúng là:

1. **POE keyword map trước**.
2. **Concept/quote/design generate sau**.
3. **Scale entity cuối cùng**.

Nghĩa là:

- Keyword từ POE quyết định chiến lược SEO.
- Quote và design quyết định creative angle.
- Job title / name quyết định biến thể scale.

---

## 5. Kiến trúc module mới

Module mới nên có tên như:

- `Bulk POD Bundle Generator`
- hoặc `Design Bundle Generator`

### Input chính

- `selectedMode` = `job_title` hoặc `name`
- `selectedProductType`
- `selectedNiche`
- `poeKeywordMap`
- `preferredAngles`
- `styleLibrary`
- `entityList`
- `templateFamily`
- `toneOfVoice`

### Output chính

Với mỗi entity hoặc mỗi concept, tạo ra một bundle gồm:

- `design.png`
- `quote.txt`
- `prompt.txt`
- `title.txt`
- `bullet-points.txt`
- `description.txt`
- `search-terms.txt`
- `meta.json`

---

## 6. Flow tổng thể

### Bước 1: POE keyword mapping

Từ kết quả phân tích POE, hệ thống cần chốt:

- primary keyword cho title,
- supporting keywords cho bullets,
- semantic support keywords cho description,
- remaining relevant keywords cho search terms.

### Bước 2: Sinh concept gốc

Từ niche + product + angle, hệ thống tạo:

- 3–10 quote options,
- 1–3 concept directions,
- prompt text-to-image cho từng concept.

### Bước 3: Chọn style

Style sẽ được chọn từ `styleLibrary` do user cung cấp.

Cho phép:

- random có kiểm soát,
- hoặc random trong một nhóm style phù hợp với niche,
- hoặc user chọn cố định 1 style.

### Bước 4: Tạo ảnh

Prompt thiết kế được đẩy sang hệ thống tạo ảnh ngoài app.

Use case hiện tại:

- gửi sang Google Flow,
- dùng model Banana Pro / Nano Banana Pro,
- generate ảnh,
- tải ảnh về local folder.

### Bước 5: Tạo listing files

Sau khi đã có quote và concept, app generate:

- title theo keyword strategy,
- bullets theo benefit + angle,
- description theo concept story,
- search terms theo các keyword còn lại chưa dùng.

### Bước 6: Export bundle

Mỗi bundle được lưu vào 1 folder riêng.

---

## 7. Quy tắc sinh listing đúng

### 7.1. Title

Title phải ưu tiên:

1. primary keyword,
2. entity,
3. product type,
4. occasion hoặc angle nếu còn chỗ.

Ví dụ logic:

```text
[Entity] [Primary Angle] [Product Type] [Occasion]
```

### 7.2. Bullet points

Bullets phải bám vào:

- đối tượng nhận quà,
- ngữ cảnh sử dụng,
- cảm xúc hoặc identity,
- quality/product facts,
- angle của quote/design.

### 7.3. Description

Description nên kể ngắn gọn:

- sản phẩm dành cho ai,
- vì sao quote/design phù hợp,
- khi nào nên mua làm quà,
- product context.

### 7.4. Search terms

Search terms không nên copy lại nguyên title.

Chỉ dùng:

- synonym,
- alternate phrasing,
- modifier còn sót,
- buyer-intent terms chưa xuất hiện ở title/bullets.

---

## 8. Mapping giữa quote/design và listing

Điểm quan trọng nhất là:

**listing phải phù hợp với quote/design, nhưng không được phá keyword strategy gốc từ POE**.

### Nghĩa là

- Quote thay đổi -> bullets và description có thể thay đổi theo angle.
- Nhưng title và search terms vẫn phải bám vào keyword map chuẩn.

### Ví dụ

Nếu POE cho thấy niche tốt là `teacher retirement mug`:

- Title phải vẫn xoay quanh `teacher retirement mug`.
- Nếu quote là hài hước, bullets có thể nói về humor.
- Nếu quote là sentimental, bullets/description sẽ đổi sang appreciation.
- Search terms vẫn phải giữ semantic relevance quanh retirement + teacher + gift + mug.

---

## 9. Cách scale cho 20 seller accounts

### Chiến lược phù hợp

Thay vì tạo hoàn toàn mới cho từng account, nên dùng:

- `1 niche keyword map`
- `1–3 master concepts`
- `N entity variants`

### Công thức

```text
1 niche -> 3 concepts -> 50 job titles hoặc 50 names -> 150 bundles
```

### Lợi ích

- giữ consistency,
- tiết kiệm thời gian,
- dễ QA,
- dễ kiểm soát trùng lặp,
- phù hợp với sản xuất hàng tuần.

---

## 10. Style library

App cần cho phép user upload hoặc định nghĩa `style library`.

### Mỗi style nên có

- `styleName`
- `visualDirection`
- `layoutHints`
- `colorHints`
- `fontMood`
- `elementsToInclude`
- `elementsToAvoid`
- `bestFitNiches`

### Ví dụ style

- Retro Sunset
- Vintage Distressed Typography
- Minimal Clean Text
- Cute Kawaii
- Bold Office Humor
- Script Appreciation Gift

---

## 11. Quote generation

### Input cho quote engine

- niche
- entity
- product type
- angle
- tone
- style

### Output quote engine

- 3–10 quote options
- 1 best quote score
- note lý do chọn

### Rule bắt buộc

Quote phải:

- ngắn vừa đủ cho thiết kế POD,
- nghe tự nhiên,
- đúng context niche,
- không nhồi keyword cứng,
- không lệch khỏi product intent.

---

## 12. Prompt text-to-image generation

Prompt phải được xây theo hướng **text-based POD design prompt**, không phải prompt minh họa chung chung.

### Prompt cần gồm

- product context,
- selected quote,
- visual style,
- typography direction,
- layout direction,
- color direction,
- background requirement,
- print-ready preference,
- tránh các yếu tố không mong muốn.

### Ví dụ cấu trúc prompt

```text
Create a print-ready POD design for a coffee mug. Main quote: "...". Style: vintage distressed typography. Clean centered layout, high readability, 2–3 colors, transparent background look, commercial POD style, no mockup, no scene, no extra text beyond the main quote.
```

---

## 13. Tích hợp với Google Flow

App không nhất thiết phải sinh ảnh trực tiếp bằng model nội bộ.

Nó có thể:

1. generate prompt,
2. gửi prompt sang Google Flow,
3. dùng Banana Pro / Nano Banana Pro,
4. lấy ảnh trả về,
5. lưu ảnh trong folder output.

### Cần tách rõ 2 phần

- app tạo **prompt chuẩn hóa**,
- service ngoài tạo **ảnh**.

---

## 14. Cấu trúc folder output

Mỗi concept hoặc mỗi entity nên có một folder riêng.

### Cấu trúc đề xuất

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

### meta.json nên chứa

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

## 15. Cơ chế scale

### Với job_title mode

Từ 1 concept gốc, app thay:

- entity trong quote nếu phù hợp,
- entity trong title,
- entity trong bullets,
- entity trong search terms,
- prompt nếu artwork cần personalization.

### Với name mode

Từ 1 concept gốc, app thay:

- name trong quote nếu design là personalized,
- name trong title,
- name trong bullets,
- name trong search terms,
- name trong prompt nếu ảnh phải render tên riêng.

---

## 16. QA và guardrails

Đây là phần bắt buộc nếu muốn chạy sản xuất thật.

### 16.1. Quote QA

- loại quote quá dài,
- loại quote nghe gượng,
- loại quote lạc niche,
- loại quote bị trùng quá sát.

### 16.2. Listing QA

- title không vượt giới hạn,
- không nhồi keyword,
- bullet rõ nghĩa,
- search terms không lặp title quá mức,
- description không lệch angle.

### 16.3. Design QA

- prompt rõ ràng,
- text phù hợp để render,
- không có quá nhiều chữ,
- style đúng whitelist,
- output đủ rõ để in POD.

### 16.4. Duplicate QA

- không tạo 2 bundle gần như giống hệt nhau,
- cảnh báo nếu quote/design/title trùng quá mức,
- hỗ trợ dedupe trước export.

---

## 17. UI đề xuất

Có thể thêm khu mới trong Step 4 hoặc Step 5.

### Tên khu

- `Design Bundle Generator`
- `POD Bundle Export`
- `AI Design + Listing Bundle`

### Các control chính

- chọn style library
- random style on/off
- số quote options
- số concept variants
- generate prompt
- generate design bundle
- export all bundles

---

## 18. Acceptance criteria

Bản nâng cấp được coi là đạt khi:

1. App cũ vẫn giữ nguyên stepper chính.
2. User có thể nạp `style data`.
3. App generate được quote text phù hợp với niche.
4. App generate được prompt text-to-image theo từng concept.
5. App map keyword từ POE vào title, bullets, description, search terms.
6. App scale được theo `job title` hoặc `name`.
7. App export mỗi concept/entity thành 1 folder riêng.
8. Mỗi folder có đủ:
   - `design.png`
   - `quote.txt`
   - `prompt.txt`
   - `title.txt`
   - `bullet-points.txt`
   - `description.txt`
   - `search-terms.txt`
   - `meta.json`
9. Có QA để hạn chế duplicate và lỗi keyword placement.
10. Có thể dùng flow này cho sản xuất hàng tuần trên nhiều seller accounts.

---

## 19. Prompt cho Antigravity

Please upgrade the existing POD Listing Assistant app with a new module called `Bulk POD Bundle Generator`.

Requirements:
- Keep the current app and stepper flow.
- Reuse the existing POE keyword analysis and keyword-field mapping.
- Allow users to upload or define a `style library` for POD design generation.
- Generate 3–10 quote options per concept.
- Generate a text-to-image prompt for each selected quote and style.
- Support external image generation workflow via Google Flow using Banana Pro / Nano Banana Pro.
- After image generation, save the returned design image together with listing text files in the same folder.
- Generate `title.txt`, `bullet-points.txt`, `description.txt`, and `search-terms.txt` based on the analyzed keyword map and the chosen quote/design angle.
- Support bulk scaling for both `job_title` mode and `name` mode.
- Export one bundle folder per concept or per entity.
- Add QA safeguards for duplicate concepts, keyword stuffing, weak quotes, and repeated outputs.

---

## 20. Kết luận

Giải pháp phù hợp nhất cho quy mô nhiều seller accounts là:

- dùng POE để chốt keyword strategy,
- dùng AI để sinh concept quote + design prompt,
- dùng style library để định hướng hình ảnh,
- và export toàn bộ thành bundle folder để scale hàng loạt.

Đây là cách vừa giữ được tính hệ thống, vừa phù hợp với quy trình sản xuất POD thực tế hàng tuần.
