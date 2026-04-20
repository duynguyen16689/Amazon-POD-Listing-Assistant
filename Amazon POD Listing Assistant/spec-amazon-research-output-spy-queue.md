# Spec: Amazon Research Output / Spy Queue

## 1. Mục tiêu

Tài liệu này mô tả một panel mới trong ứng dụng để biến kết quả phân tích keyword/niche thành **gợi ý tìm mẫu trên Amazon**.

Mục tiêu của panel này là:

1. Giúp user đi từ **kết quả phân tích** sang **hành động nghiên cứu thực tế**.
2. Tạo ra các **search phrases** có thể dùng ngay trên Amazon.
3. Gom các candidate tốt vào một hàng đợi nghiên cứu gọi là **Spy Queue**.
4. Giúp user đọc được **nên search gì**, **nên soi gì**, và **vì sao nên soi**.

---

## 2. Vì sao cần panel này

Hiện tại app đã làm tốt phần:

- chọn niche
- phân tích keyword
- chấm điểm keyword/niche
- generate listing theo mode

Nhưng app vẫn thiếu một nhịp rất quan trọng:

**biến kết quả phân tích thành hành động nghiên cứu mẫu trên Amazon**.

User không chỉ cần biết keyword nào tốt.
User còn cần biết:

- nên gõ cụm nào trên Amazon
- nên xem mẫu nào trước
- nên quan sát title, image, review theo góc nào
- nên lưu candidate nào để soi tiếp

---

## 3. Vị trí nên đặt trong app

Có 2 phương án hợp lý:

### Phương án A

Đặt panel này ở cuối **Step 3 — Analysis**.

Lý do:
- user vừa xem score xong là có thể chuyển sang research ngay
- phù hợp với flow từ phân tích -> xác thực ngoài thị trường

### Phương án B

Đặt panel này ở đầu **Step 4 — Listing**.

Lý do:
- user có thể chọn mẫu/angle ngoài Amazon trước khi generate listing
- phù hợp nếu Step 4 là nơi ra quyết định về creative direction

### Khuyến nghị

Nên ưu tiên **Phương án A**: hiển thị ở cuối Step 3, vì đây là bước nối trực tiếp giữa analysis và market validation.

---

## 4. Tên panel đề xuất

Có thể chọn một trong các tên sau:

- `Amazon Research Output`
- `Amazon Search Suggestions`
- `Spy Queue`
- `Gợi ý tìm mẫu trên Amazon`
- `Danh sách nghiên cứu Amazon`

### Khuyến nghị

Dùng tên song ngữ dễ hiểu:

`Amazon Research Output (Gợi ý tìm mẫu trên Amazon)`

---

## 5. Dữ liệu đầu vào cho panel

Panel này phải lấy dữ liệu từ kết quả phân tích hiện có trong app.

### Input tối thiểu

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

### Input mở rộng nếu có

- `topTermsInNiche`
- `bestConversionTerm`
- `topVolumeTerm`
- `fastestGrowingTerm`
- `keywordCluster`
- `listingTemplateFamily`

---

## 6. Logic chọn keyword để đẩy sang output

Không nên đẩy toàn bộ keyword vào panel.
Chỉ nên đẩy những candidate đủ tốt để đáng đi spy mẫu.

### Rule gợi ý

Một keyword/niche chỉ được đưa vào output khi:

- `relevance >= threshold`
- và `conversion >= threshold mềm`
- hoặc `click >= threshold mềm`

### Logic ưu tiên

Ưu tiên theo thứ tự:

1. `Relevance`
2. `Conversion`
3. `Click`
4. `Volume`
5. `Growth`

### Giải thích

- Từ khóa phải đúng ngữ cảnh trước.
- Sau đó mới xét tín hiệu mua.
- Click cho biết nó có hút sự chú ý không.
- Volume giúp đo độ lớn nhu cầu.
- Growth là chỉ số phụ để soi trend.

---

## 7. Output mỗi item phải có gì

Mỗi item trong panel nên là một card hoặc một row có cấu trúc rõ ràng.

### Trường bắt buộc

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

### Ví dụ data model

```js
{
  seedKeyword: 'dad mug',
  entity: 'Boss',
  mode: 'job_title',
  productType: 'Coffee Mug',
  primaryPhrase: 'boss mug',
  secondaryPhrases: [
    'best boss mug',
    'funny boss mug',
    'boss coffee mug',
    'boss gift mug'
  ],
  researchAngle: 'office humor',
  whyInspect: 'High relevance and strong conversion-oriented signal',
  priority: 'High',
  actions: ['copy', 'openAmazon', 'addToQueue']
}
```

---

## 8. Công thức tạo search phrases

App phải sinh search phrases từ:

- mode
- entity
- product type
- niche seed
- preferred angles
- template family

### 8.1. Với job_title mode

Công thức:

- `[jobTitle] mug`
- `best [jobTitle] mug`
- `funny [jobTitle] mug`
- `[jobTitle] coffee mug`
- `[jobTitle] gift mug`
- `[jobTitle] appreciation mug`
- `[jobTitle] office mug`

Ví dụ:

- `boss mug`
- `funny boss mug`
- `best boss coffee mug`

### 8.2. Với name mode

Công thức:

- `[name] mug`
- `personalized [name] mug`
- `[name] coffee mug`
- `[name] gift mug`
- `custom [name] mug`
- `cute [name] mug`

Ví dụ:

- `emma mug`
- `personalized emma mug`
- `emma coffee mug`

### 8.3. Theo angle

Nếu chọn angle humor:

- thêm prefix/suffix: `funny`, `sarcastic`, `witty`

Nếu chọn angle appreciation:

- thêm: `thank you`, `appreciation`, `best`

Nếu chọn angle family:

- thêm: `gift for`, `from daughter`, `from son`, `family`

Nếu chọn angle profession pride:

- thêm: `proud`, `professional`, `occupation`, `career`

---

## 9. Nội dung gợi ý user nên soi gì

Mỗi item nên có một phần `What to inspect on Amazon`.

### Checklist đề xuất

- kiểm tra autocomplete của Amazon
- xem top 12 hoặc top 24 listing đầu tiên
- ghi lại pattern title lặp lại nhiều nhất
- xem ảnh chính đang nghiêng về text-based hay illustration-based
- xem mức giá phổ biến
- xem số lượng review nổi bật
- đọc review 3 sao trở xuống để tìm điểm khách chê
- kiểm tra angle đang dẫn đầu là humor, gift, identity hay family

### Ví dụ text ngắn

`Kiểm tra top results để xem angle nào đang dẫn đầu, pattern title nào lặp lại nhiều, và review đang khen/chê điểm gì.`

---

## 10. Hành động trong UI

Mỗi item nên có 3 action cơ bản:

- `Sao chép từ khóa`
- `Mở Amazon`
- `Thêm vào Spy Queue`

### Action mở Amazon

Tạo URL search theo phrase:

```text
https://www.amazon.com/s?k={encoded_search_phrase}
```

### Action thêm vào queue

Lưu item sang danh sách nghiên cứu để user review sau.

---

## 11. Spy Queue riêng

Ngoài panel output, nên có một khu lưu các mục user chọn để nghiên cứu sâu hơn.

### Trường trong Spy Queue

- keyword chính
- phrase đã chọn
- angle
- priority
- note thủ công của user
- trạng thái

### Trạng thái đề xuất

- `Chưa xem`
- `Đang soi`
- `Đáng thử`
- `Bỏ qua`

### Hành động thêm

- thêm note
- đổi trạng thái
- xóa khỏi queue
- gửi sang bước listing

---

## 12. Giao diện đề xuất

### Dạng hiển thị

Nên dùng card list hoặc table nhẹ.

### Mỗi card nên có

- tiêu đề phrase chính
- badge ưu tiên
- badge mode
- badge angle
- danh sách phrase phụ
- lý do nên kiểm tra
- nút action

### Ví dụ card

**boss mug**

- Mode: Job Title
- Product: Coffee Mug
- Angle: Hài hước công sở
- Priority: Cao
- Phrase phụ: `best boss mug`, `funny boss mug`, `boss gift mug`
- Lý do: `Độ liên quan cao, tín hiệu chuyển đổi tốt`
- Nút: `Sao chép`, `Mở Amazon`, `Thêm vào Spy Queue`

---

## 13. Việt hóa UI text

### Tên cột / label

- `Primary search phrase` -> `Từ khóa tìm mẫu chính`
- `Secondary search phrases` -> `Từ khóa phụ`
- `Research angle` -> `Góc nên soi`
- `Why inspect` -> `Lý do nên kiểm tra`
- `Priority` -> `Mức ưu tiên`
- `Actions` -> `Thao tác`

### Badge ưu tiên

- `High` -> `Cao`
- `Medium` -> `Trung bình`
- `Low` -> `Thấp`

### Badge trạng thái queue

- `Not reviewed` -> `Chưa xem`
- `Reviewing` -> `Đang soi`
- `Promising` -> `Đáng thử`
- `Discarded` -> `Bỏ qua`

---

## 14. Điều kiện để phrase được gợi ý

Một phrase nên được xuất ra khi thỏa các điều kiện như sau:

### Nhóm ưu tiên cao

- relevance cao
- conversion khá trở lên
- phrase rõ buyer intent
- bám đúng product type

### Nhóm cần cẩn trọng

- volume cao nhưng relevance thấp
- phrase quá rộng
- phrase không rõ intent mua hàng

### Rule hiển thị warning

Nếu phrase có volume cao nhưng relevance thấp, app nên hiển thị warning:

`Từ khóa này có nhu cầu lớn nhưng chưa đủ khớp với product type/mode. Chỉ nên dùng để tham khảo thêm.`

---

## 15. Kết nối với Step 4 Listing

Spy Queue không nên đứng riêng hoàn toàn.
Nó nên có khả năng đẩy dữ liệu sang bước Listing.

### Dữ liệu có thể truyền tiếp

- angle đã chọn
- phrase chính
- phrase phụ nổi bật
- note từ user
- ưu tiên creative direction

### Mục tiêu

Giúp Step 4 generate listing bám sát:

- ngôn ngữ đang thắng trên marketplace
- buyer intent thật
- angle đã được market validation sơ bộ

---

## 16. Acceptance criteria

Bản triển khai được coi là đạt khi:

1. App có panel `Amazon Research Output` hoặc tên tương đương.
2. Panel này tự tạo search phrase từ kết quả phân tích.
3. Phrase được sinh đúng theo mode `job_title` hoặc `name`.
4. Mỗi item có lý do nên kiểm tra và góc nên soi.
5. Có nút `Mở Amazon` để search trực tiếp.
6. Có nút `Thêm vào Spy Queue` để lưu candidate.
7. Spy Queue có trạng thái và ghi chú thủ công.
8. User có thể chuyển candidate từ queue sang bước Listing.

---

## 17. Prompt ngắn cho Antigravity

Please add a new panel called `Amazon Research Output` after Step 3 Analysis.

Requirements:
- Convert analyzed keyword/niche results into Amazon search suggestions.
- Generate search phrases based on selected mode, product type, entity, niche seed, and preferred angles.
- Support both `job_title` mode and `name` mode.
- Each item must show: primary phrase, secondary phrases, research angle, why inspect, priority, and actions.
- Add actions: `Copy phrase`, `Open Amazon`, `Add to Spy Queue`.
- Add a separate `Spy Queue` list with note field and status management.
- Keep Vietnamese UI labels for viewer readability.
- Make this panel a bridge between Analysis and Listing.

---

## 18. Kết luận

Panel này là bước nối còn thiếu giữa **phân tích dữ liệu** và **nghiên cứu mẫu thực tế trên Amazon**.

Khi có `Amazon Research Output`, user sẽ không chỉ nhìn thấy điểm số mà còn biết ngay:

- nên search gì
- nên xem mẫu nào trước
- nên soi góc nào
- nên lưu candidate nào để phát triển listing

Điều này giúp workflow của app thực tế hơn, dễ dùng hơn, và bám sát cách người bán nghiên cứu cơ hội trên Amazon ngoài đời thực.
