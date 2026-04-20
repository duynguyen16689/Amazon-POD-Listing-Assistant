# Spec cập nhật UI: mode-aware batch input + Việt hóa ghi chú Step 2 và Step 3

## 1. Mục tiêu cập nhật

Tài liệu này cập nhật thêm các yêu cầu mới cho ứng dụng POD Listing Assistant:

1. Giữ nguyên rule: Step 5 phải phụ thuộc vào mode đã chọn ở Step 1.
2. Bổ sung khu giải thích chỉ số ở Step 3 để user dễ đọc kết quả.
3. Việt hóa phần ghi chú ở **Bước 3 (Analysis)** để viewer dễ hiểu.
4. Việt hóa phần **Preferred Angles** ở **Bước 2 (Setup)** để viewer dễ thao tác.

---

## 2. Các vấn đề cần sửa

### 2.1. Step 5 chưa phụ thuộc hoàn toàn vào mode

Hiện tại workflow đúng phải là:

- Chọn `JobTitle Data` ở Step 1 -> Step 5 nhập **job title**.
- Chọn `Name Data` ở Step 1 -> Step 5 nhập **name**.

Nếu user chọn `Name Data` nhưng Step 5 vẫn bắt nhập `Job Title List` thì đây là bug UI/workflow.

### 2.2. Step 3 đang có ghi chú tiếng Anh

Ở màn **Keyword Intelligence / Analysis**, các khối như:

- `Priority Guide`
- `Metric Legend`
- giải thích `Raw POE Metrics`
- giải thích `Internal App Scores`

đang để tiếng Anh, nên với viewer nội bộ sẽ khó đọc nhanh và khó hiểu đúng mức ưu tiên.

### 2.3. Step 2 phần Preferred Angles đang là tiếng Anh

Các tùy chọn angle như:

- Funny / Humor
- Sarcastic / Witty
- Cute / Sweet
- Appreciation / Thank You
- Profession Pride
- Office / Work Humor
- Motivational / Inspirational
- Gift / Gifting
- Minimal / Clean
- Family / Relationship

nên được Việt hóa để user chọn đúng ý đồ nội dung nhanh hơn.

---

## 3. Rule logic bắt buộc

```text
If selectedMode = job_title -> Step 5 input = Job Title List
If selectedMode = name -> Step 5 input = Name List
```

### Nguyên tắc

Mode được chọn ở Step 1 phải chi phối toàn bộ luồng sau đó:

- setup context
- listing generation
- batch scale
- export labels

Batch input là `entity input`, không phải một khối cố định dành riêng cho job title.

---

## 4. Sửa Step 5 theo mode

### 4.1. Khi mode = job_title

Hiển thị:

- Title: `Step 5 — Job Title List`
- Helper text: `Dán mỗi chức danh trên một dòng. Hệ thống sẽ tự xóa dòng trùng.`
- Placeholder:
  - Boss
  - Teacher
  - Nurse
  - Manager
  - Analyst

### 4.2. Khi mode = name

Hiển thị:

- Title: `Step 5 — Name List`
- Helper text: `Dán mỗi tên trên một dòng. Hệ thống sẽ tự xóa dòng trùng.`
- Placeholder:
  - Emma
  - Olivia
  - Liam
  - Noah
  - Sophia

### 4.3. Đổi tên state trung tính

Không dùng các biến hard-code như:

- `batchJobTitles`
- `jobTitleList`

Nên thay bằng:

- `batchEntities`
- `entityList`
- `batchInputType`

Ví dụ:

```js
state.selectedMode = 'job_title' | 'name';
state.batchInputType = state.selectedMode;
state.batchEntities = [];
```

---

## 5. Việt hóa Step 2: Preferred Angles

### 5.1. Đổi tiêu đề và mô tả

Hiện tại nên đổi:

- `Preferred Angles (optional)`
- `Hint the AI toward specific angles. Leave unchecked to auto-detect from data.`

thành:

- `Góc triển khai ưu tiên (không bắt buộc)`
- `Gợi ý hướng nội dung cho AI. Nếu không chọn, hệ thống sẽ tự suy ra từ dữ liệu.`

### 5.2. Dịch toàn bộ angle labels sang tiếng Việt

Map đề xuất:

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

### 5.3. Gợi ý hiển thị song ngữ nếu cần

Nếu đội nội bộ vẫn quen tiếng Anh, có thể dùng format song ngữ:

- `Hài hước / Vui nhộn (Funny / Humor)`
- `Tri ân / Cảm ơn (Appreciation / Thank You)`

Tuy nhiên, nếu ưu tiên viewer dễ hiểu, nên để **tiếng Việt là chính**, tiếng Anh là phụ hoặc chỉ dùng trong tooltip.

---

## 6. Việt hóa Step 3: Analysis notes

### 6.1. Khối Priority Guide

Đổi tiêu đề:

- `PRIORITY GUIDE` -> `THỨ TỰ ƯU TIÊN`

Đổi nội dung thành tiếng Việt:

1. `Relevance — Phải khớp product type và mode; đây là điều kiện lọc đầu tiên.`
2. `Conversion — Tín hiệu mua mạnh nhất trong dữ liệu POE.`
3. `Click — Cho biết từ khóa thu hút click tốt đến đâu.`
4. `Volume — Thể hiện quy mô nhu cầu, nhưng volume cao chưa chắc là từ khóa tốt nhất.`
5. `Growth — Tín hiệu xu hướng, nên dùng như chỉ số phụ.`

Dòng note cuối:

- `Volume cao một mình không đảm bảo đó là từ khóa tốt nhất.`

### 6.2. Khối Metric Legend

Đổi tiêu đề:

- `METRIC LEGEND` -> `CHÚ GIẢI CHỈ SỐ`

#### Nhóm 1: Raw POE Metrics

Đổi:

- `Raw POE Metrics — sourced directly from Amazon report:`

thành:

- `Chỉ số gốc từ báo cáo POE — lấy trực tiếp từ dữ liệu Amazon:`

Mapping:

- `Search Volume` -> `Lượng tìm kiếm`
- `Click Share` -> `Tỷ lệ click`
- `Conversion Rate` -> `Tỷ lệ chuyển đổi`
- `Growth Rate` -> `Tốc độ tăng trưởng`

Giải thích đề xuất:

- `Lượng tìm kiếm` -> `Tổng nhu cầu tìm kiếm trong 90/360 ngày.`
- `Tỷ lệ click` -> `Tỷ phần click mà các sản phẩm nổi bật đang nhận.`
- `Tỷ lệ chuyển đổi` -> `Tỷ lệ tìm kiếm dẫn đến mua hàng.`
- `Tốc độ tăng trưởng` -> `Mức tăng trưởng nhu cầu theo thời gian.`

#### Nhóm 2: Internal App Scores

Đổi:

- `Internal App Scores — computed by this app, not Amazon:`

thành:

- `Điểm nội bộ của ứng dụng — do app tính, không phải chỉ số chính thức từ Amazon:`

Mapping:

- `Relevance` -> `Độ liên quan`
- `KW Score` -> `Điểm từ khóa`
- `Niche Score` -> `Điểm ngách`
- `Trend Score` -> `Điểm xu hướng`

Giải thích đề xuất:

- `Độ liên quan` -> `Mức độ khớp giữa từ khóa/ngách với loại sản phẩm và mode đã chọn.`
- `Điểm từ khóa` -> `Điểm tổng hợp để xếp hạng từ khóa.`
- `Điểm ngách` -> `Điểm cơ hội tổng hợp của ngách.`
- `Điểm xu hướng` -> `Điểm tăng trưởng đã chuẩn hóa trong app.`

### 6.3. Rule hiển thị cần nhấn mạnh

Ở Step 3 phải có một note rõ ràng:

```text
Lưu ý: các chỉ số như Relevance, KW Score, Niche Score, Trend Score là điểm nội bộ do ứng dụng tính toán để hỗ trợ xếp hạng, không phải điểm gốc từ Amazon.
```

---

## 7. Gợi ý wording tiếng Việt cho Step 3

### 7.1. Header khu Analysis

- `Keyword Intelligence` -> `Phân tích từ khóa`
- `25 keywords scored · 0 rejected · Name Mode` -> `Đã chấm 25 từ khóa · 0 bị loại · Chế độ Name`
- `Re-analyze` -> `Phân tích lại`

### 7.2. Tooltip ngắn gọn

- `Relevance` -> `Độ khớp với sản phẩm và mode`
- `Volume` -> `Mức độ có nhu cầu tìm kiếm`
- `Conv` -> `Mức độ có tín hiệu mua`
- `Click` -> `Khả năng thu hút click`
- `Growth` -> `Mức tăng trưởng theo thời gian`

---

## 8. Gợi ý wording tiếng Việt cho Step 2

### 8.1. Các label chính

- `Analysis Setup` -> `Thiết lập phân tích`
- `Analysis Config` -> `Cấu hình phân tích`
- `Product Type` -> `Loại sản phẩm`
- `Data Mode` -> `Chế độ dữ liệu`
- `Tone of Voice` -> `Giọng điệu nội dung`
- `AI Keyword Advisor` -> `AI gợi ý từ khóa`
- `Enabled` -> `Đang bật`

### 8.2. Gợi ý tone of voice tiếng Việt

- `Balanced` -> `Cân bằng`
- `Playful` -> `Vui vẻ`
- `Warm` -> `Ấm áp`
- `Professional` -> `Chuyên nghiệp`
- `Bold` -> `Mạnh / nổi bật`

---

## 9. Khu output để gợi ý search mẫu trên Amazon

Ngoài các phần trên, nên bổ sung một panel output riêng sau Step 3 hoặc trong Step 4:

- `Gợi ý tìm mẫu trên Amazon`
- hoặc `Amazon Research Output`

### Mỗi item output nên gồm

- `Primary search phrase`
- `Secondary search phrases`
- `Research angle`
- `Lý do nên kiểm tra`
- `Mức ưu tiên`

### Ví dụ hiển thị tiếng Việt

- `Từ khóa chính:` `boss mug`
- `Từ khóa phụ:` `best boss mug`, `funny boss mug`, `boss coffee mug`
- `Góc nên soi:` `Hài hước công sở`
- `Lý do:` `Độ liên quan cao, tín hiệu chuyển đổi tốt`
- `Hành động:` `Sao chép từ khóa`, `Mở Amazon`, `Thêm vào danh sách spy`

---

## 10. Acceptance criteria

Bản cập nhật được coi là đúng khi:

1. Nếu chọn `Name Data` ở Step 1 thì Step 5 hiển thị `Name List`.
2. Nếu chọn `JobTitle Data` ở Step 1 thì Step 5 hiển thị `Job Title List`.
3. Phần `Preferred Angles` ở Step 2 được Việt hóa để viewer dễ hiểu.
4. Phần ghi chú và chú giải ở Step 3 được Việt hóa.
5. User có thể phân biệt rõ đâu là chỉ số gốc từ POE và đâu là điểm nội bộ của app.
6. App hiển thị rõ thứ tự ưu tiên: `Độ liên quan > Chuyển đổi > Click > Volume > Tăng trưởng`.
7. Có khu output hoặc queue để gợi ý phrase đi tìm mẫu trên Amazon.

---

## 11. Prompt ngắn cho Antigravity

Please update the app UI with the following requirements:

- Keep Step 5 mode-aware.
- If selected mode is `name`, Step 5 must show `Name List` input.
- If selected mode is `job_title`, Step 5 must show `Job Title List` input.
- Replace hard-coded batch wording with an entity-based structure.
- Translate Step 2 `Preferred Angles` into Vietnamese for easier viewer comprehension.
- Translate Step 3 `Priority Guide`, `Metric Legend`, and metric explanations into Vietnamese.
- Clearly separate raw POE metrics from internal app scores.
- Keep the same stepper flow, but improve readability for Vietnamese viewers.
- Add a dedicated Amazon research output area with suggested search phrases.

---

## 12. Kết luận

Bản cập nhật này không chỉ sửa logic mode của Step 5 mà còn cải thiện đáng kể khả năng đọc hiểu của viewer nội bộ.

Việc Việt hóa Step 2 và Step 3 sẽ giúp user thao tác nhanh hơn, hiểu đúng ý nghĩa các chỉ số, và dùng kết quả phân tích để chuyển sang bước tìm mẫu trên Amazon một cách rõ ràng hơn.
