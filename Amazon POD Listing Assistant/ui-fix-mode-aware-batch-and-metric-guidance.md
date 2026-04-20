# UI Fix Spec: Mode-Dependent Batch Input and Metric Guidance

## 1. Mục tiêu sửa ứng dụng

Bản sửa này tập trung vào hai vấn đề UI/logic:

1. Bước 5 đang hard-code cho Job Title input.
2. Ứng dụng chưa giải thích rõ ý nghĩa các chỉ số sau khi phân tích.

Mục tiêu là làm cho workflow nhất quán với mode dữ liệu đã chọn từ đầu, đồng thời giúp user hiểu rõ cách đọc kết quả phân tích.

---

## 2. Vấn đề hiện tại

### 2.1. Lệch mode giữa Step 1 và Step 5

Hiện tại, Step 1 cho phép chọn dữ liệu theo mode:

- JobTitle
- Name

Nhưng ở Step 5, giao diện batch input chỉ hiển thị dạng **Job Title List**.

Điều này gây lỗi logic:

- nếu user chọn **JobTitle data** thì Step 5 là hợp lý
- nếu user chọn **Name data** thì Step 5 bị sai, vì vẫn bắt user nhập job titles

### 2.2. Thiếu chú thích về các chỉ số phân tích

Màn hình Analysis đang hiển thị các chỉ số như:

- Score
- Relevance
- Volume
- Conv
- Click
- Terms
- Best Conv.
- Top Volume
- Fastest Growing

Nhưng chưa nói rõ:

- chỉ số nào là metric gốc từ POE
- chỉ số nào là score nội bộ của app
- chỉ số nào nên ưu tiên hơn khi đọc kết quả
- lý do tại sao phải ưu tiên theo thứ tự đó

---

## 3. Logic đúng cần áp dụng

Ứng dụng hiện được thiết kế theo 2 mode lớn:

- `job_title`
- `name`

Vì vậy, mọi bước về sau phải kế thừa mode đã chọn từ Step 1.

### 3.1. Rule bắt buộc

```text
If selectedMode = job_title -> Step 5 input type = job titles
If selectedMode = name -> Step 5 input type = names
```

### 3.2. Nguyên tắc

Batch input không phải một block độc lập.
Nó là **entity input** để đổ vào template system theo mode.

Cho nên:

- JobTitle mode -> entity = job title
- Name mode -> entity = personal name

---

## 4. Yêu cầu sửa Step 5

## 4.1. Đổi tên khối input

Không nên hard-code tiêu đề là:

- `Job Title List`

Phải đổi thành tiêu đề động theo mode.

### Khi mode = job_title

- Title: `Step 5 — Job Title List`
- Helper text: `Paste one job title per line. Duplicates will be removed automatically.`
- Placeholder ví dụ:
  - Boss
  - Teacher
  - Nurse
  - Manager
  - Analyst

### Khi mode = name

- Title: `Step 5 — Name List`
- Helper text: `Paste one name per line. Duplicates will be removed automatically.`
- Placeholder ví dụ:
  - Emma
  - Olivia
  - Liam
  - Noah
  - Sophia

## 4.2. Đổi tên biến state

Không nên dùng biến mang tính hard-code như:

- `batchJobTitles`
- `jobTitleList`

Nên thay bằng biến trung tính:

- `batchEntities`
- `entityList`
- `batchInputType`

Ví dụ state:

```js
{
  selectedMode: 'job_title' | 'name',
  batchInputType: 'job_title' | 'name',
  batchEntities: []
}
```

## 4.3. Validation theo mode

### job_title mode

Validation có thể gồm:

- trim whitespace
- remove empty lines
- dedupe case-insensitive
- giữ cụm job title hợp lệ như `Senior Manager`, `HR Director`, `Nurse Practitioner`

### name mode

Validation có thể gồm:

- trim whitespace
- remove empty lines
- dedupe case-insensitive
- chấp nhận first name hoặc short full name
- cảnh báo nếu input chứa quá nhiều từ kiểu job title phrase

---

## 5. Yêu cầu sửa text hướng dẫn trong Batch Scale

## 5.1. Mô tả đầu trang

Hiện tại phần mô tả nên được đổi sang dạng trung tính hơn.

Thay vì viết ngầm hiểu là job title, hãy dùng text trung tính:

- `Configure the settings on the left, paste your entities, and click Generate Batch.`

Trong đó `entities` sẽ đại diện cho:

- job titles khi mode = job_title
- names khi mode = name

## 5.2. Badge giải thích

Thêm badge hoặc tooltip như sau:

- `1 entity per line`
- `Template controls the structure`
- `Keywords stay locked`
- `Mode controls entity type`

---

## 6. Chú thích chỉ số ở màn hình Analysis

Ứng dụng phải thêm phần giải thích rõ ràng cho user.

## 6.1. Phân biệt metric gốc và score nội bộ

### Metric gốc từ dữ liệu POE

Đây là các giá trị đến từ dữ liệu đã lấy từ report POE:

- Search Volume
- Search Volume Growth
- Click Share
- Search Conversion Rate
- Top Clicked Products

### Score nội bộ của app

Đây là các giá trị app tự tính:

- Relevance
- Score
- Volume score chuẩn hóa
- Conv score chuẩn hóa
- Click score chuẩn hóa
- Niche ranking score

App phải ghi chú rõ rằng đây là **application-derived scores**, không phải điểm chính thức của Amazon.

## 6.2. Tooltip nên có cho từng cột

### Score

`Overall internal ranking score for this niche or keyword group. Higher means stronger combined opportunity based on relevance, demand, click, and conversion signals.`

### Relevance

`How well this niche or term matches the selected product type, mode, and customer-need context.`

### Volume

`Normalized demand signal derived from Search Volume.`

### Conv

`Normalized buying-intent signal derived from Search Conversion Rate.`

### Click

`Normalized click-attraction signal derived from Click Share.`

### Terms

`Number of search terms considered inside this niche group.`

### Best Conv.

`The niche or term with the highest conversion-oriented score in the current analysis set.`

### Top Volume

`The niche or term with the highest search volume in the current analysis set.`

### Fastest Growing

`The niche or term with the strongest growth signal based on growth fields currently loaded.`

---

## 7. Phải ghi rõ chỉ số nào ưu tiên nhất

Ứng dụng nên có một help box cố định hoặc info panel với nội dung sau:

### Thứ tự ưu tiên khuyến nghị

1. **Relevance**
2. **Conversion**
3. **Click**
4. **Volume**
5. **Growth**

### Giải thích

- **Relevance** là điều kiện lọc đầu tiên; term không đúng product type hoặc không đúng mode thì không nên ưu tiên, dù volume cao.
- **Conversion** là tín hiệu mua mạnh nhất trong nhóm metric hành vi.
- **Click** cho biết term có hút click tốt không.
- **Volume** cho biết quy mô cầu, nhưng không tự động đồng nghĩa với chất lượng.
- **Growth** hữu ích để phát hiện xu hướng, nhưng nên là tín hiệu phụ.

## 7.1. UI text gợi ý

Một info card nhỏ có thể ghi:

```text
Priority guide:
Relevance first, then Conversion, then Click, then Volume, then Growth.
High volume alone does not guarantee the best keyword.
```

---

## 8. Sửa luồng Stepper

Stepper hiện đang là:

1. Data Sources
2. Setup
3. Analysis
4. Listing
5. Batch Scale
6. Export

Điều này giữ nguyên.

Nhưng Step 5 phải phản ứng theo dữ liệu đã chọn ở Step 1 và Setup.

### Rule UI

- nếu selectedMode = `job_title` -> hiển thị control cho job titles
- nếu selectedMode = `name` -> hiển thị control cho names
- nếu selectedProductType thay đổi -> helper text ở Step 5 không đổi logic entity, chỉ đổi gợi ý về output

---

## 9. Cập nhật kiến trúc code

## 9.1. State

Trong `js/state.js`, thêm hoặc sửa:

```js
state.selectedMode = 'job_title' | 'name';
state.batchInputType = state.selectedMode;
state.batchEntities = [];
```

## 9.2. UI Batch Screen

Trong `js/ui/screen-batch.js`:

- render title động theo `selectedMode`
- render helper text động theo `selectedMode`
- render placeholder động theo `selectedMode`
- đổi label từ `Job Title List` thành `Entity List` ở lớp component gốc, sau đó map ra text hiển thị cụ thể

## 9.3. Generator

Trong `js/batch-generator.js`:

- dùng `batchEntities`
- map entity vào đúng slot theo mode

Ví dụ:

```js
if (state.selectedMode === 'job_title') {
  listingUnit.jobTitle = entity;
}

if (state.selectedMode === 'name') {
  listingUnit.nameSlot = entity;
}
```

## 9.4. AI prompt context

Trong `js/ai-generator.js`:

- truyền `selectedMode`
- truyền `entityType`
- truyền đúng slot value cho GPT rewrite layer

Không được để prompt chỉ nói về job title nếu current mode là name.

---

## 10. Sửa wording ở màn Listing và Batch

Nếu current mode là Name, các text sau cần đổi tương ứng:

- `Scale to Batch` vẫn giữ được
- nhưng subtitle / helper text phải nói về `names`
- preview cards phải hiện `Name` thay vì `Job Title`
- mapping summary phải nói `Entity Type: Name`

Nếu current mode là JobTitle:

- hiển thị `Entity Type: Job Title`

---

## 11. Acceptance criteria

Bản sửa được coi là đúng khi:

1. User chọn **Name mode** ở Step 1.
2. Sang Step 5 thấy tiêu đề là **Name List**.
3. Placeholder hiển thị ví dụ tên người, không phải job title.
4. Batch generation tạo listing units với `nameSlot`, không phải `jobTitle`.
5. Tooltip ở màn Analysis giải thích rõ từng chỉ số.
6. Có info panel nói rõ thứ tự ưu tiên: Relevance > Conversion > Click > Volume > Growth.
7. User nhìn vào app có thể phân biệt đâu là **raw POE metrics** và đâu là **internal app scores**.

---

## 12. Prompt ngắn cho Antigravity

Please fix the app UI and state flow so that **Batch Scale depends on the selected mode**.

Requirements:
- If Step 1 selected mode is `job_title`, Step 5 must show **Job Title List** input.
- If Step 1 selected mode is `name`, Step 5 must show **Name List** input.
- Replace hard-coded batch job-title wording with a neutral entity-based architecture.
- Use `batchEntities` instead of `batchJobTitles`.
- Map entities into `jobTitle` slots for job_title mode and `nameSlot` for name mode.
- Add tooltips and guidance in Analysis explaining which values are raw POE metrics and which are internal app scores.
- Add a visible priority guide: **Relevance > Conversion > Click > Volume > Growth**.
- Keep the stepper structure the same, but make Step 5 mode-aware.

---

## 13. Kết luận

Bản sửa này là bắt buộc để ứng dụng nhất quán với kiến trúc 2 mode đã thiết kế.

Nếu không sửa, user chọn Name mode nhưng vẫn phải nhập Job Title ở Batch Scale, dẫn tới sai workflow, sai slot mapping, và gây hiểu nhầm khi generate listing hàng loạt.

Đồng thời, việc bổ sung giải thích chỉ số sẽ giúp user hiểu rõ cách đọc kết quả phân tích, biết metric nào quan trọng hơn, và tránh hiểu nhầm internal scores là metric chính thức từ Amazon.
