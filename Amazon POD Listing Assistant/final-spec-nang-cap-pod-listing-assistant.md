# FINAL SPEC — Nâng cấp ứng dụng POD Listing Assistant

## 1. Mục tiêu

Tài liệu này là bản final để cập nhật **trên ứng dụng hiện tại**, không phải tạo app mới.

Phạm vi nâng cấp gồm 4 nhóm chính:

1. Sửa logic Step 5 để phụ thuộc đúng vào mode đã chọn ở Step 1.
2. Việt hóa các phần quan trọng ở Step 2 và Step 3 để viewer dễ hiểu.
3. Thêm panel `Amazon Research Output / Spy Queue` để chuyển từ phân tích sang tìm mẫu trên Amazon.
4. Sửa lỗi generator tạo phrase bị trùng token sản phẩm như `mug mug`.

---

## 2. Giữ nguyên app cũ

Bản nâng cấp này phải được triển khai **trên app hiện tại**.

Không đổi product nền, không tách sang app mới, không thay stepper flow cũ.

Stepper vẫn giữ nguyên:

1. Data Sources
2. Setup
3. Analysis
4. Listing
5. Batch Scale
6. Export

Chỉ nâng cấp UI, state flow, logic phrase generation và khu output nghiên cứu Amazon.

---

## 3. Rule bắt buộc của Step 1 -> Step 5

Mode ở Step 1 phải chi phối toàn bộ flow về sau.

### Rule chính

```text
If selectedMode = job_title -> Step 5 input = Job Title List
If selectedMode = name -> Step 5 input = Name List
```

### Ý nghĩa

Batch input là `entity input`, không phải block cố định cho job title.

Vì vậy:

- `JobTitle Data` -> nhập danh sách job title.
- `Name Data` -> nhập danh sách name.

### UI Step 5

#### Khi mode = job_title

- Title: `Step 5 — Job Title List`
- Helper text: `Dán mỗi chức danh trên một dòng. Hệ thống sẽ tự xóa dòng trùng.`
- Placeholder:
  - Boss
  - Teacher
  - Nurse
  - Manager
  - Analyst

#### Khi mode = name

- Title: `Step 5 — Name List`
- Helper text: `Dán mỗi tên trên một dòng. Hệ thống sẽ tự xóa dòng trùng.`
- Placeholder:
  - Emma
  - Olivia
  - Liam
  - Noah
  - Sophia

### State đề xuất

Không dùng biến hard-code như:

- `batchJobTitles`
- `jobTitleList`

Dùng biến trung tính:

```js
state.selectedMode = 'job_title' | 'name';
state.batchInputType = state.selectedMode;
state.batchEntities = [];
```

---

## 4. Việt hóa Step 2

### Đổi text chính

- `Analysis Setup` -> `Thiết lập phân tích`
- `Analysis Config` -> `Cấu hình phân tích`
- `Product Type` -> `Loại sản phẩm`
- `Data Mode` -> `Chế độ dữ liệu`
- `Tone of Voice` -> `Giọng điệu nội dung`
- `AI Keyword Advisor` -> `AI gợi ý từ khóa`
- `Enabled` -> `Đang bật`

### Preferred Angles

Đổi:

- `Preferred Angles (optional)` -> `Góc triển khai ưu tiên (không bắt buộc)`
- `Hint the AI toward specific angles. Leave unchecked to auto-detect from data.`
  -> `Gợi ý hướng nội dung cho AI. Nếu không chọn, hệ thống sẽ tự suy ra từ dữ liệu.`

### Dịch angle labels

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

### Tone of voice tiếng Việt

- `Balanced` -> `Cân bằng`
- `Playful` -> `Vui vẻ`
- `Warm` -> `Ấm áp`
- `Professional` -> `Chuyên nghiệp`
- `Bold` -> `Mạnh / nổi bật`

---

## 5. Việt hóa Step 3

### Header

- `Keyword Intelligence` -> `Phân tích từ khóa`
- `Re-analyze` -> `Phân tích lại`
- `25 keywords scored · 0 rejected · Name Mode`
  -> `Đã chấm 25 từ khóa · 0 bị loại · Chế độ Name`

### Priority Guide

Đổi `PRIORITY GUIDE` thành `THỨ TỰ ƯU TIÊN`.

Nội dung hiển thị:

1. `Độ liên quan` — Phải khớp product type và mode; đây là điều kiện lọc đầu tiên.
2. `Chuyển đổi` — Tín hiệu mua mạnh nhất trong dữ liệu POE.
3. `Click` — Cho biết từ khóa thu hút click tốt đến đâu.
4. `Volume` — Thể hiện quy mô nhu cầu, nhưng volume cao chưa chắc là từ khóa tốt nhất.
5. `Tăng trưởng` — Tín hiệu xu hướng, nên dùng như chỉ số phụ.

Note cuối:

`Volume cao một mình không đảm bảo đó là từ khóa tốt nhất.`

### Metric Legend

Đổi `METRIC LEGEND` thành `CHÚ GIẢI CHỈ SỐ`.

#### Nhóm 1: Chỉ số gốc từ POE

Đổi:

`Chỉ số gốc từ báo cáo POE — lấy trực tiếp từ dữ liệu Amazon:`

Map:

- `Search Volume` -> `Lượng tìm kiếm`
- `Click Share` -> `Tỷ lệ click`
- `Conversion Rate` -> `Tỷ lệ chuyển đổi`
- `Growth Rate` -> `Tốc độ tăng trưởng`

Giải thích:

- `Lượng tìm kiếm` -> `Tổng nhu cầu tìm kiếm trong 90/360 ngày.`
- `Tỷ lệ click` -> `Tỷ phần click mà các sản phẩm nổi bật đang nhận.`
- `Tỷ lệ chuyển đổi` -> `Tỷ lệ tìm kiếm dẫn đến mua hàng.`
- `Tốc độ tăng trưởng` -> `Mức tăng trưởng nhu cầu theo thời gian.`

#### Nhóm 2: Điểm nội bộ của app

Đổi:

`Điểm nội bộ của ứng dụng — do app tính, không phải chỉ số chính thức từ Amazon:`

Map:

- `Relevance` -> `Độ liên quan`
- `KW Score` -> `Điểm từ khóa`
- `Niche Score` -> `Điểm ngách`
- `Trend Score` -> `Điểm xu hướng`

Giải thích:

- `Độ liên quan` -> `Mức độ khớp giữa từ khóa/ngách với loại sản phẩm và mode đã chọn.`
- `Điểm từ khóa` -> `Điểm tổng hợp để xếp hạng từ khóa.`
- `Điểm ngách` -> `Điểm cơ hội tổng hợp của ngách.`
- `Điểm xu hướng` -> `Điểm tăng trưởng đã chuẩn hóa trong app.`

### Note bắt buộc

```text
Lưu ý: các chỉ số như Relevance, KW Score, Niche Score, Trend Score là điểm nội bộ do ứng dụng tính toán để hỗ trợ xếp hạng, không phải điểm gốc từ Amazon.
```

---

## 6. Amazon Research Output

Cần thêm một panel mới sau Step 3 Analysis.

### Tên đề xuất

`Amazon Research Output (Gợi ý tìm mẫu trên Amazon)`

### Mục tiêu

Panel này dùng để biến kết quả phân tích keyword/niche thành hành động nghiên cứu thực tế trên Amazon.

User cần nhìn thấy:

- nên search gì
- nên soi góc nào
- vì sao nên kiểm tra
- candidate nào đáng lưu lại

### Dữ liệu đầu vào

- `selectedMode`
- `selectedProductType`
- `selectedNiches`
- `topKeywords`
- `relevanceScore`
- `conversionScore`
- `clickScore`
- `volumeScore`
- `growthScore`
- `preferredAngles`

### Rule đưa keyword sang output

Không đẩy toàn bộ keyword vào panel.

Chỉ đưa sang panel các candidate có:

- relevance đạt ngưỡng
- và conversion hoặc click đủ tốt

### Thứ tự ưu tiên

1. Relevance
2. Conversion
3. Click
4. Volume
5. Growth

---

## 7. Cấu trúc item trong Research Output

Mỗi item nên có:

- `Seed keyword`
- `Entity`
- `Mode`
- `Product type`
- `Primary search phrase`
- `Secondary search phrases`
- `Research angle`
- `Why inspect`
- `Priority label`
- `Actions`

### UI labels tiếng Việt

- `Primary search phrase` -> `Từ khóa tìm mẫu chính`
- `Secondary search phrases` -> `Từ khóa phụ`
- `Research angle` -> `Góc nên soi`
- `Why inspect` -> `Lý do nên kiểm tra`
- `Priority` -> `Mức ưu tiên`
- `Actions` -> `Thao tác`

### Action buttons

- `Sao chép từ khóa`
- `Mở Amazon`
- `Thêm vào Spy Queue`

URL mở Amazon:

```text
https://www.amazon.com/s?k={encoded_search_phrase}
```

---

## 8. Spy Queue

Cần có một khu lưu các mục user muốn nghiên cứu sâu hơn.

### Trường dữ liệu

- keyword chính
- phrase đã chọn
- angle
- priority
- note thủ công
- trạng thái

### Trạng thái

- `Chưa xem`
- `Đang soi`
- `Đáng thử`
- `Bỏ qua`

### Action trong queue

- thêm note
- đổi trạng thái
- xóa khỏi queue
- gửi sang Step 4 Listing

---

## 9. Logic sinh search phrase

Phrase phải được sinh từ:

- mode
- entity
- product type
- niche seed
- preferred angles
- template family

### Job title mode

Ví dụ pattern:

- `[jobTitle] mug`
- `best [jobTitle] mug`
- `funny [jobTitle] mug`
- `[jobTitle] coffee mug`
- `[jobTitle] gift mug`

### Name mode

Ví dụ pattern:

- `[name] mug`
- `personalized [name] mug`
- `[name] coffee mug`
- `[name] gift mug`
- `custom [name] mug`

### Theo angle

- humor -> thêm `funny`, `sarcastic`, `witty`
- appreciation -> thêm `thank you`, `appreciation`, `best`
- family -> thêm `gift for`, `from daughter`, `from son`, `family`
- profession pride -> thêm `proud`, `professional`, `career`

---

## 10. Sửa lỗi `mug mug`

Hiện tại generator đang ghép phrase theo kiểu append product token mà chưa kiểm tra phrase đã chứa token sản phẩm hay chưa.

Vì vậy mới sinh ra các phrase lỗi như:

- `retirement mug mug`
- `retirement coffee mug mug`
- `funny coffee mugs for women mug`

### Nguyên nhân

Generator có thể đang làm kiểu:

```js
phrase = basePhrase + ' ' + productToken
```

Nếu `basePhrase` đã có `mug` hoặc `coffee mug` thì khi append thêm `mug` sẽ bị trùng.

### Rule fix bắt buộc

Trước khi render hoặc lưu phrase, phải chạy bước cleanup:

1. normalize lowercase và whitespace
2. kiểm tra token sản phẩm đã có ở cuối phrase chưa
3. remove bigram trùng kiểu `mug mug`, `shirt shirt`
4. dedupe phrase gần giống nhau trong cùng một card

### Ví dụ đúng

- `retirement mug` -> giữ nguyên
- `retirement coffee mug` -> giữ nguyên
- `retirement mug mug` -> sửa thành `retirement mug`
- `funny coffee mugs for women mug` -> sửa thành `funny coffee mugs for women`
- `retirement coffee mug for men mug` -> sửa thành `retirement coffee mug for men`

### Hàm đề xuất

- `normalizeSearchPhrase()`
- `removeRepeatedProductToken()`
- `dedupeSecondaryPhrases()`

### Nguyên tắc

Lỗi này phải sửa ở **generator layer**, không phải chỉ sửa text hiển thị ngoài UI.

---

## 11. Checklist viewer nên soi trên Amazon

Mỗi item trong Amazon Research Output nên gợi ý user kiểm tra:

- autocomplete Amazon
- top 12 hoặc top 24 listing đầu tiên
- pattern title lặp lại nhiều nhất
- ảnh chính đang nghiêng về typography hay illustration
- mức giá phổ biến
- review nổi bật
- review 3 sao trở xuống để tìm điểm bị chê
- angle đang dẫn đầu là humor, gift, identity hay family

Text gợi ý ngắn:

`Kiểm tra top results để xem angle nào đang dẫn đầu, pattern title nào lặp lại nhiều, và review đang khen/chê điểm gì.`

---

## 12. Acceptance criteria final

Bản final được coi là đạt khi:

1. App cũ được nâng cấp, không tạo app mới.
2. Stepper cũ được giữ nguyên.
3. Step 5 đổi đúng theo mode đã chọn ở Step 1.
4. Step 2 được Việt hóa, đặc biệt là Preferred Angles.
5. Step 3 được Việt hóa, đặc biệt là Priority Guide và Metric Legend.
6. User phân biệt được chỉ số gốc POE và điểm nội bộ của app.
7. Có panel `Amazon Research Output` sau Step 3.
8. Panel này sinh được search phrases theo mode.
9. Có `Spy Queue` để lưu candidate nghiên cứu.
10. Có action `Mở Amazon` và `Thêm vào Spy Queue`.
11. Generator không còn tạo phrase trùng kiểu `mug mug`.
12. Secondary phrases được dedupe sạch trước khi render.

---

## 13. Prompt final cho Antigravity

Please implement the following upgrades on the existing POD Listing Assistant app.

Requirements:
- Keep the current app and current stepper flow.
- Make Step 5 depend on the mode selected in Step 1.
- If mode is `name`, show `Name List` input.
- If mode is `job_title`, show `Job Title List` input.
- Replace hard-coded batch job-title wording with a neutral entity-based architecture.
- Vietnamese-localize Step 2 labels, especially `Preferred Angles`.
- Vietnamese-localize Step 3 labels, especially `Priority Guide` and `Metric Legend`.
- Clearly separate raw POE metrics from internal app scores.
- Add a new panel after Step 3 called `Amazon Research Output`.
- Generate Amazon search phrases from analyzed keyword/niche results.
- Support both `job_title` mode and `name` mode in phrase generation.
- Add actions: `Copy phrase`, `Open Amazon`, `Add to Spy Queue`.
- Add a `Spy Queue` with notes and statuses.
- Fix phrase generator duplication bugs such as `mug mug`.
- Add normalization and deduplication before rendering search phrases.

---

## 14. Kết luận

Đây là bản spec final để sửa toàn bộ các vấn đề đã phát hiện trong app hiện tại.

Trọng tâm là làm cho workflow nhất quán hơn, viewer dễ hiểu hơn, và biến kết quả phân tích thành hành động nghiên cứu Amazon thực tế mà không còn lỗi phrase trùng như `mug mug`.
