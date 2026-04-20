# UI PARITY PATCH — Desktop app phải bám giao diện và flow của web app

## 1. Kết luận

Desktop app **hoàn toàn có thể** theo giao diện và flow xử lý như web app.

Nếu hiện tại desktop đang khác nhiều, thì đó **không phải vì Python/PyQt không làm được**, mà vì implementation/spec đã bị lệch khỏi nguyên tắc parity.

---

## 2. Nguyên tắc đúng

Desktop app là bản **port giao diện + logic** của web app, không phải bản redesign tự do.

Điều đó có nghĩa là:

- UI structure phải bám web app.
- Stepper flow phải bám web app.
- Trật tự thao tác phải bám web app.
- Tên step, cách user chọn mode, chọn sheet, chọn niche, setup, analysis, listing, bundle, export phải bám web app.

Nếu cần khác, phải có chỉ đạo sản phẩm rõ ràng.

---

## 3. So sánh ảnh web và desktop hiện tại

Từ các ảnh web đã gửi, flow đúng của app web đang là:

1. Data Sources
2. Setup
3. Analysis
4. Listing
5. Bundle Generator
6. Export

Trong Step 1 của web app:

- user **chọn data sheet / mode** trước,
- sau đó mới **chọn niches để analyze**,
- và mới bấm continue sang Setup.

Tức là Step 1 web app là một **màn chọn nguồn + chọn niche**, không phải màn technical fetch preview thuần túy.

---

## 4. Chỗ desktop đang bị lệch

### 4.1. Lệch về Data Sources

Desktop hiện đang thiên về kiểu:

- nhập URL,
- load tabs,
- fetch,
- preview rows,
- merge,

Cách này mang tính kỹ thuật quá mạnh.

Trong khi web app đang thiên về:

- chọn **sheet loại nào** (Name Data / Job Data),
- chọn **niche nào sẽ phân tích**,
- rồi mới đi tiếp.

### 4.2. Lệch về stepper

Desktop side menu kiểu:

- Data Sources
- Setup
- Analysis
- Listing
- Batch Scale
- Design Bundle
- Export

Trong khi ảnh web mới nhất bạn gửi đang thể hiện flow:

- Data Sources
- Setup
- Analysis
- Listing
- Bundle Generator
- Export

Nghĩa là desktop không nên tự thêm step hoặc đổi thứ tự flow nếu web không như vậy.

### 4.3. Lệch về Bundle Generator

Desktop đang có xu hướng biến Bundle Generator thành một màn riêng có logic nặng hơn web.

Trong khi web app thể hiện nó như một step nằm sau Listing, vẫn cùng hệ design language, và cùng flow xử lý từ keyword -> listing -> bundle.

### 4.4. Lệch về style ngôn ngữ hiển thị

Web app hiện đang dùng kết hợp:

- tiếng Việt cho phần viewer-facing chính,
- một số nhãn kỹ thuật tiếng Anh giữ nguyên,
- card layout, spacing, visual grouping rất rõ.

Desktop cần bám đúng cách tổ chức đó, thay vì chuyển sang form desktop nặng tính tool nội bộ.

---

## 5. Rule parity UI bắt buộc

### Rule 1

Desktop phải dùng **cùng stepper flow** như web app bản hiện tại.

### Rule 2

Mỗi step trên desktop phải map 1-1 với web app:

- cùng mục đích,
- cùng thứ tự user action,
- cùng dữ liệu đầu vào/đầu ra,
- cùng cách user hiểu màn hình.

### Rule 3

Không biến step business thành step kỹ thuật.

Ví dụ:
- web app Step 1 là chọn data sheet + niches,
- thì desktop cũng phải là chọn data sheet + niches,
- không được biến thành một màn fetch API technical-centered.

### Rule 4

Desktop có thể thêm capability kỹ thuật nền (filesystem, watch folder, export folder...), nhưng **không được làm đổi UX chính**.

---

## 6. Mapping UI đúng giữa web và desktop

### Step 1 — Data Sources

Desktop phải bám web như sau:

#### Khu 1: Select Data Sheet

- card `Name Data`
- card `Job Data`
- trạng thái selected
- nút reload tabs / edit URL
- khu `Add another Google Sheet`

#### Khu 2: Select Niches to Analyze

- radio `Analyze all niches`
- radio `Select specific niches`
- grid/list các niche tabs
- row count / mode auto-set info
- nút `Continue to Setup`

### Step 2 — Setup

Giữ layout như web:

- Analysis Config bên trái
- Preferred Angles bên phải
- AI Keyword Advisor bên phải dưới
- CTA `Phân tích từ khóa`

### Step 3 — Analysis

Giữ layout như web:

- Priority Guide
- Chú giải chỉ số
- summary metrics cards
- bảng `Xếp hạng cơ hội theo Ngách`

### Step 4 — Listing

Giữ layout như web:

- Title drafts
- Bullet points
- Description
- Backend search terms
- AI Keyword Strategy panel
- Keywords Used panel

### Step 5 — Bundle Generator

Giữ layout như web:

- chọn style
- tạo quote
- prompt preview
- danh sách entities / name list hoặc job title list
- khu Google Flow profiles
- khu bundles generated

### Step 6 — Export

Giữ đúng vai trò export cuối cùng.

---

## 7. Flow xử lý đúng theo web app

### Step 1

- chọn data source card (`Name Data` hoặc `Job Data`)
- load niche tabs
- chọn all niches hoặc selected niches
- continue

### Step 2

- chọn product
- xác nhận mode auto-set từ sheet
- chọn preferred angles
- cấu hình AI advisor
- chạy analysis

### Step 3

- review niche ranking
- xem keyword metrics
- xem raw POE vs internal scores
- quyết định niche/keyword strategy

### Step 4

- review listing drafts
- edit title / bullets / description / backend terms
- xem AI keyword strategy

### Step 5

- tạo style + quote + prompt
- nhập entity list
- generate bundles
- chuẩn bị Google Flow workflow

### Step 6

- export bundle/package cuối cùng

---

## 8. Python/PyQt có làm giống web được không?

Có.

PyQt6 hoàn toàn có thể làm được:

- stepper ngang như web,
- card layout,
- grid cards,
- radio groups,
- scroll areas,
- dark theme,
- side panels,
- metric cards,
- editable text areas,
- split layout trái/phải,
- button styles gần giống web.

Vấn đề hiện tại không phải do công nghệ.

Vấn đề là implementation đang đi theo hướng desktop utility hơn là web parity.

---

## 9. Chỉ đạo cần đưa cho dev

Developer phải làm theo rule này:

```text
Web UI + web flow = source of truth.
Desktop app = visual and workflow port of that source of truth.
Do not redesign steps unless explicitly approved.
```

### Cụ thể

- dùng ảnh web làm reference chính,
- map từng screen web sang từng screen desktop,
- không tự thêm step `Batch Scale` nếu web bản hiện tại không có step riêng đó,
- không tách Data Sources thành màn kỹ thuật fetch quá sâu,
- không đổi vị trí Bundle Generator nếu web đã chốt vị trí của nó.

---

## 10. Acceptance criteria UI parity

Desktop UI được coi là đúng khi:

1. Stepper flow giống web app hiện tại.
2. Data Sources giống web về structure: chọn sheet -> chọn niche -> continue.
3. Setup giống web về bố cục card trái/phải.
4. Analysis giống web về các block chính.
5. Listing giống web về draft areas + strategy panel.
6. Bundle Generator giống web về các block style / quote / prompt / entities / Google Flow.
7. Export là bước cuối giống web.
8. Không có step hoặc flow phụ làm user cảm thấy đây là app khác.

---

## 11. Kết luận

Desktop app **phải** theo giao diện và flow xử lý như web app.

Nếu hiện tại chưa giống, đó là lỗi parity của spec/implementation, không phải giới hạn của Python desktop.
