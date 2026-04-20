# Upgrade Spec: Scalable Listing Generation for Amazon Coffee Mug

## 1. Mục tiêu nâng cấp

Phiên bản nâng cấp này không chỉ dừng ở việc phân tích keyword từ dữ liệu POE và generate ra một listing đơn lẻ.

Mục tiêu mới là xây một hệ thống có khả năng **scale up listing generation** một cách có kiểm soát cho hai loại data lớn:

- **JobTitle**
- **Name**

Ứng dụng phải giúp người dùng tạo ra nhiều listing draft từ cùng một logic dữ liệu, nhưng vẫn giữ được:

- keyword relevance
- customer intent alignment
- niche context
- listing readability
- khả năng mở rộng sang nghiên cứu mẫu và quảng cáo về sau

---

## 2. Nguyên tắc cốt lõi của phần nâng cấp

### 2.1. Không scale từ một câu text

App không được hiểu “title AI generate ra” là sản phẩm cuối cùng để nhân bản một cách mù quáng.

Thay vào đó, app phải hiểu output listing là kết quả của:

- dữ liệu niche
- dữ liệu search terms
- role assignment của keyword
- listing template
- angle template
- audience / recipient / job title slot

Tức là phải scale từ **hệ thống template + slot + keyword role**, không scale từ một câu hoàn chỉnh.

### 2.2. Giữ nguyên triết lý dữ liệu POE

Dữ liệu gốc vẫn phải đi theo trật tự:

- Customer Need = context của niche
- Search Term = đơn vị phân tích chính
- Search Volume / Click Share / Search Conversion / Growth = tín hiệu định lượng
- Top Clicked Products = evidence phụ cho marketplace reality

### 2.3. Scale phải có kiểm soát

Mỗi listing generate ra phải trace được về:

- niche nào
- mode nào
- keyword nào được chọn cho title
- keyword nào được chọn cho bullet
- keyword nào vào backend
- template nào đã được dùng
- slot nào đã được thay thế

---

## 3. Vấn đề cần giải quyết

Hiện tại app đã có logic:

- đọc dữ liệu từ Google Sheets
- phân tích Search Terms trong từng Customer Need
- phân vai keyword vào title / bullet / description / backend
- generate listing draft

Nhưng để **scale up**, app cần giải thêm bài toán sau:

1. Làm sao tạo nhiều listing từ cùng một logic keyword mà không bị lặp nhàm chán?
2. Làm sao generate theo data Name và JobTitle hàng loạt mà vẫn đúng ngữ cảnh?
3. Làm sao để output AI không trở thành “câu văn chết”, mà trở thành một **template có thể tái sử dụng**?
4. Làm sao để người dùng tiến tới tạo file list hàng loạt nhanh hơn?

---

## 4. Hướng giải đúng: scale theo template system

Ứng dụng phải được nâng cấp để coi mỗi listing là sự kết hợp của 5 lớp:

1. **Niche context**
2. **Keyword role map**
3. **Angle**
4. **Template structure**
5. **Dynamic slots**

### 4.1. Niche context

Ví dụ:

- boss mug
- teacher mug
- mom mug
- custom mug

Niche context quyết định:

- buyer intent
- marketplace context
- style ngôn ngữ phù hợp

### 4.2. Keyword role map

Mỗi listing phải có sẵn map:

- primary title keyword
- secondary title keyword
- bullet keyword set
- description support keyword set
- backend keyword set

### 4.3. Angle

Angle là lớp điều khiển giọng và hướng triển khai, ví dụ:

- funny
- office humor
- appreciation gift
- profession pride
- personalized gift
- family gift
- cute
- sarcastic

### 4.4. Template structure

Template structure là khung cố định để sinh listing.

Ví dụ title template:

```text
[Angle] + [Recipient / JobTitle / Name Slot] + [Product Type] + [Gift / Use-case Phrase]
```

### 4.5. Dynamic slots

Slots là những phần sẽ được thay theo data scale:

- job title
- recipient role
- first name
- initial
- angle modifier
- occasion
- audience phrase

---

## 5. Hai hệ thống scale riêng

App phải có 2 hệ thống scale riêng vì data gốc đã chia làm 2 mode.

## 5.1. JobTitle Scale System

Dùng cho các niche và term thiên về:

- profession
- boss / employee / team / office
- supervisor / manager / analyst / specialist
- work humor
- office gift

Mục tiêu là scale theo structure:

```text
[Angle] + [Job Title] + [Coffee Mug] + [Gift / Work / Humor Phrase]
```

Ví dụ skeleton:

- Funny [Job Title] Coffee Mug
- [Job Title] Mug Gift for Office Humor
- Appreciation Gift for [Job Title]
- Work Humor [Job Title] Coffee Cup

## 5.2. Name Scale System

Dùng cho các niche và term thiên về:

- custom
- initial
- family role
- recipient role
- personalized gift
- relationship gift

Mục tiêu là scale theo structure:

```text
[Angle / Personalized] + [Recipient Role / Name Slot] + [Coffee Mug] + [Gift Phrase]
```

Ví dụ skeleton:

- Personalized [Recipient Role] Coffee Mug
- Custom [Name] Mug Gift
- Initial [Recipient Role] Coffee Cup
- Funny [Name] Mug for Gift Giving

---

## 6. Scale framework cấp dữ liệu

App không nên chỉ generate 1 listing mỗi lần.

Nó phải cho phép tạo ra **listing units**.

Một listing unit gồm:

- mode
- customer need
- primary angle
- primary title keyword
- secondary title keyword
- bullet keyword set
- backend keyword set
- template family
- slot values
- generated output

### 6.1. Listing unit cho JobTitle

Ví dụ:

```json
{
  "mode": "job_title",
  "customer_need": "boss mug",
  "template_family": "office_humor_v1",
  "job_title": "Boss",
  "primary_angle": "office humor",
  "primary_title_keyword": "boss mug",
  "secondary_title_keyword": "coffee mug gift"
}
```

### 6.2. Listing unit cho Name

Ví dụ:

```json
{
  "mode": "name",
  "customer_need": "mom mug",
  "template_family": "personalized_family_v1",
  "recipient_role": "Mom",
  "name_slot": "Emma",
  "primary_angle": "personalized gift",
  "primary_title_keyword": "mom mug",
  "secondary_title_keyword": "custom coffee mug"
}
```

---

## 7. Nâng cấp logic generate title

Hiện tại app generate title từ keyword shortlist.

Bản nâng cấp phải đổi sang logic:

### Bước 1

Chọn **title template family** phù hợp với mode + angle.

### Bước 2

Chèn primary keyword vào vị trí core.

### Bước 3

Chèn secondary keyword vào vị trí support.

### Bước 4

Thay slot động như job title, recipient role, first name, gift intent.

### Bước 5

GPT-5 Mini rewrite title để tự nhiên hơn, nhưng không làm mất core keyword.

### 7.1. Template families đề xuất cho title

#### JobTitle

- job_identity_v1
- office_humor_v1
- appreciation_v1
- work_gift_v1

#### Name

- personalized_family_v1
- custom_recipient_v1
- initial_gift_v1
- relationship_gift_v1

### 7.2. Ví dụ template title

#### JobTitle templates

```text
[Angle] [JobTitle] Coffee Mug
[JobTitle] Mug Gift for [Audience / Use-case]
[Angle] Coffee Mug for [JobTitle]
[JobTitle] Coffee Cup, [Gift Phrase]
```

#### Name templates

```text
Personalized [RecipientRole] Coffee Mug
Custom [RecipientRole] Mug Gift
[Name] [RecipientRole] Coffee Mug
Initial [RecipientRole] Mug Gift
```

---

## 8. Nâng cấp logic generate bullet points

Bullet points không nên được viết lại hoàn toàn từ đầu cho mỗi listing.

Thay vào đó, app phải có **bullet intent templates**.

## 8.1. 5 bullet buckets cố định

Mỗi listing nên có 5 buckets:

1. Audience / Recipient
2. Occasion / Gift intent
3. Style / Angle
4. Product experience / mug use-case
5. Emotional / niche resonance

## 8.2. Bullet scale logic

App cần lưu:

- bullet bucket type
- supporting keyword(s)
- template family
- generated text

Ví dụ bucket template:

### Audience bucket

```text
A thoughtful mug idea for [Recipient / JobTitle / Role].
```

### Occasion bucket

```text
Works well as a gift for [occasion] and everyday desk use.
```

### Style bucket

```text
Designed for buyers who enjoy [angle] and niche-specific humor.
```

### Use-case bucket

```text
A fun coffee mug choice for home, office, or daily routine moments.
```

### Emotional bucket

```text
A great fit for people who connect with [niche identity / relationship identity].
```

### 8.3. Scale rule

Khi scale, app chỉ cần thay:

- recipient / job title
- angle phrase
- occasion phrase
- niche identity phrase

Còn 5 bucket structure vẫn giữ ổn định.

---

## 9. Nâng cấp logic generate description

Description nên được xây từ module, không nên viết như một paragraph ngẫu hứng mỗi lần.

## 9.1. Description modules

- opening summary
- audience / recipient fit
- angle explanation
- gift / use-case explanation
- closing keyword support line

## 9.2. Description template

```text
[Opening summary].
[Recipient / audience fit].
[Angle explanation].
[Gift / use-case].
[Support phrase].
```

## 9.3. Scale rule

App thay module bằng slot values và keyword sets.

GPT-5 Mini chỉ rewrite để mượt hơn, nhưng vẫn phải giữ đủ:

- primary title keyword context
- angle
- audience / recipient
- product type

---

## 10. Nâng cấp logic generate backend search terms

Backend không nên được AI generate như một câu.

Nó phải được tạo từ **term assembly system**.

## 10.1. Backend sources

App assemble backend từ:

- unused shortlisted terms
- singular / plural variations
- alternate phrase order
- synonyms đã được approve
- niche support phrases chưa dùng ngoài mặt listing

## 10.2. Backend rules

- không trùng lặp vô ích
- không chứa branded competitor phrase nếu không muốn đi IP
- không chứa product lệch context
- không chỉ copy nguyên title

## 10.3. Scale rule

Backend scale rất tốt nếu app có:

- dictionary of approved variations
- duplication filter
- token budget / length control

---

## 11. Scale strategy theo batch

App phải có thêm khả năng **batch generation**.

## 11.1. Batch input types

### JobTitle batch

Ví dụ input:

- Boss
- Teacher
- Nurse
- Analyst
- Manager
- Specialist

### Name batch

Ví dụ input:

- Emma
- Olivia
- Liam
- Noah
- Sophia

## 11.2. Batch logic

Với mỗi input row, app làm:

1. chọn niche / customer need
2. load keyword map đã phân tích
3. chọn template family
4. gắn slot values
5. generate listing
6. save output row

## 11.3. Batch output

Mỗi row output nên gồm:

- SKU (optional)
- mode
- customer_need
- entity_value (job title hoặc name)
- title_1
- title_2
- title_3
- bullet_1..5
- description
- backend_terms
- template_family
- primary_angle

---

## 12. Scale strategy theo variation control

Scale không có nghĩa là generate vô hạn và hy vọng đúng.

App phải có **variation control**.

## 12.1. Các tầng variation

- title variation
- bullet variation
- description variation
- backend variation

## 12.2. Ví dụ title variation control

Cho cùng một listing unit, app có thể generate:

- Variation A: keyword-first
- Variation B: audience-first
- Variation C: gift-intent-first

Nhưng cả 3 variation vẫn phải dựa trên cùng keyword map.

## 12.3. Deduplication

App cần check:

- title quá giống nhau
- bullet lặp structure quá mức
- description lặp gần như toàn bộ
- backend terms bị trùng lặp lớn

---

## 13. Cấu trúc dữ liệu mới cần bổ sung

## 13.1. Template family table

```json
{
  "template_family": "office_humor_v1",
  "mode": "job_title",
  "type": "title",
  "pattern": "[Angle] [JobTitle] Coffee Mug"
}
```

## 13.2. Listing unit table

```json
{
  "listing_unit_id": "boss_001",
  "mode": "job_title",
  "customer_need": "boss mug",
  "entity_value": "Boss",
  "primary_angle": "office humor",
  "template_family": "office_humor_v1"
}
```

## 13.3. Batch output table

```json
{
  "listing_unit_id": "mom_emma_001",
  "mode": "name",
  "customer_need": "mom mug",
  "entity_value": "Emma",
  "title_1": "...",
  "bullet_1": "...",
  "description": "...",
  "backend_terms": "..."
}
```

---

## 14. Cách dùng GPT-5 Mini trong bản nâng cấp

GPT-5 Mini vẫn phải ở sau deterministic system.

## 14.1. GPT không được làm gì

- không tự nghĩ thêm keyword ngoài shortlist
- không phá template structure cốt lõi
- không bỏ primary keyword chỉ để câu văn đẹp hơn

## 14.2. GPT được làm gì

- rewrite tự nhiên hơn
- tạo variation trong giới hạn cho phép
- giúp phân biệt tone
- làm bullet và description bớt máy móc

## 14.3. GPT input nên gồm

- mode
- customer need
- entity value
- primary angle
- primary title keyword
- secondary title keyword
- bullet keyword set
- backend keyword set
- template family
- allowed variation type

---

## 15. Tính năng nâng cấp cần có trong UI

## 15.1. Template manager

Cho phép xem và chỉnh:

- title templates
- bullet bucket templates
- description modules
- backend assembly rules

## 15.2. Batch generation screen

Cho phép:

- chọn mode JobTitle hoặc Name
- chọn Customer Need
- upload / paste list names hoặc list job titles
- chọn template family
- chọn number of variations
- generate batch

## 15.3. Output review screen

Hiển thị:

- generated listing table
- duplicate risk
- keyword coverage
- tone consistency
- export buttons

---

## 16. Export format cần bổ sung

App cần export batch output thành:

- CSV
- XLSX
- JSON
- Markdown summary

### 16.1. CSV columns gợi ý

- mode
- customer_need
- entity_value
- template_family
- primary_angle
- primary_title_keyword
- secondary_title_keyword
- title_1
- title_2
- title_3
- bullet_1
- bullet_2
- bullet_3
- bullet_4
- bullet_5
- description
- backend_terms

---

## 17. Quy trình nâng cấp đầy đủ

### Giai đoạn 1: Keyword intelligence

- parse Google Sheets
- phân tích niche
- phân vai keyword
- tạo keyword maps

### Giai đoạn 2: Template system

- xây title template families
- xây bullet bucket templates
- xây description modules
- xây backend assembly logic

### Giai đoạn 3: Batch scale

- upload entity list
- map entity vào slot
- generate listing units hàng loạt
- dedupe và export

---

## 18. Ràng buộc chất lượng của bản nâng cấp

- scale phải dựa trên keyword map thật
- scale phải dựa trên mode thật
- scale phải trace được template family
- output phải giải thích được vì sao cấu trúc đó được dùng
- GPT không được phá deterministic shortlist
- batch generation phải có duplicate control

---

## 19. Prompt tóm tắt cho Antigravity

Upgrade the existing Amazon POD Coffee Mug keyword intelligence app into a **scalable listing generation system**.

Current app already:
- reads Google Sheets POE-derived data
- analyzes Search Terms by Customer Need
- scores keywords
- classifies keywords into title / bullet / description / backend
- generates single listing drafts

Upgrade requirements:
- add a template-based scaling system
- support two separate scale modes: **JobTitle** and **Name**
- treat every generated listing as a **listing unit**
- use template families for title, bullet buckets, description modules, and backend assembly
- allow dynamic slots such as job title, recipient role, first name, initial, occasion, angle modifier
- support batch generation from a pasted or uploaded list of names or job titles
- generate multiple controlled variations per listing unit
- add duplicate control and variation control
- keep deterministic keyword maps as the source of truth
- only use GPT-5 Mini after keyword filtering and template assignment
- export batch outputs as CSV/XLSX/JSON/Markdown

Important constraints:
- do not scale from raw generated text alone
- scale from template + slot + keyword role system
- do not let GPT invent unsupported keywords
- keep all outputs traceable to Customer Need, keyword map, and template family

---

## 20. Kết luận

Bản nâng cấp này chuyển app từ một **listing generator đơn lẻ** thành một **listing production system có thể scale**.

Điểm khác biệt lớn nhất là:

- không scale từ câu text hoàn chỉnh
- scale từ cấu trúc dữ liệu
- scale từ keyword role
- scale từ template families
- scale từ dynamic slots

Đây là hướng đúng để tạo hàng loạt title, bullet points, description và backend terms cho data **JobTitle** và **Name** mà vẫn giữ logic chặt chẽ, có kiểm soát, và phù hợp với workflow bán Coffee Mug trên Amazon.
