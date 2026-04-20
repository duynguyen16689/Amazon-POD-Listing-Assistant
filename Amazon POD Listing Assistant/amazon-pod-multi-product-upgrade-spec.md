# Upgrade Spec: Multi-Product POD Keyword Intelligence and Listing Generation

## 1. Mục tiêu nâng cấp

Bản nâng cấp này mở rộng ứng dụng từ một hệ thống tập trung cho **Coffee Mug** thành một hệ thống **multi-product** phục vụ nhiều dòng POD.

Các product type mục tiêu ở giai đoạn này:

- Mug
- Shirt
- Poster
- Blanket

Mục tiêu là giữ nguyên lõi phân tích dữ liệu POE theo **Customer Need** và **Search Terms**, nhưng tách riêng lớp generate listing, template, scoring adjustment, và scale logic theo từng product type.

---

## 2. Những gì phải giữ nguyên từ hệ thống cũ

Các thành phần sau vẫn là lõi chung của toàn hệ thống:

- Data source chính là Google Sheets chứa dữ liệu chi tiết POE
- Mỗi tab tương ứng một Customer Need
- Mỗi row là một Search Term
- Các metric gốc gồm:
  - Search Volume (Past 360 days)
  - Search Volume Growth (Past 90 days)
  - Search Volume Growth (Past 180 days)
  - Click Share (Past 360 days)
  - Search Conversion Rate (Past 360 days)
  - Top Clicked Product 1/2/3 Title + ASIN
- Có 2 mode dữ liệu lớn:
  - JobTitle
  - Name

Điều này không thay đổi.

---

## 3. Fact nền từ Amazon phải tiếp tục được tôn trọng

Ứng dụng tiếp tục phải bám các fact sau về POE:

- POE được tổ chức theo **niche / customer need**.
- Một niche là tập hợp các customer search terms và products đại diện cho một nhu cầu cụ thể.
- Tab **Search Terms** cung cấp dữ liệu về top search terms, search volume, click share, search conversion rate, và top clicked products.
- Dữ liệu này có thể dùng để hiểu customer intent và hỗ trợ tối ưu listing cũng như ad campaigns.
- Search terms và products có thể tồn tại trong nhiều niches.

Các rule generate title / bullet / description / backend vẫn là **logic nội bộ của ứng dụng**, không phải rule Amazon công bố sẵn.

---

## 4. Kiến trúc mới của ứng dụng

Bản cũ có thể hiểu theo 2 trục:

- Mode: JobTitle / Name
- Customer Need: sheet / niche context

Bản mới phải nâng thành 3 trục:

1. **Mode**
   - JobTitle
   - Name

2. **Customer Need / Niche**
   - lấy từ tab đang phân tích

3. **Product Type**
   - Mug
   - Shirt
   - Poster
   - Blanket

Điều này có nghĩa là app phải xử lý phân tích theo dạng:

```text
Mode + Customer Need + Product Type
```

---

## 5. Nguyên tắc thiết kế mới

### 5.1. Keyword intelligence dùng chung

App chỉ nên có **một lõi phân tích keyword chung**.

Lõi này phụ trách:

- parse dữ liệu sheet
- hiểu Customer Need context
- hiểu Search Term metrics
- tính relevance cơ bản
- tính search-driven signals
- xếp hạng niche
- xếp hạng keyword

### 5.2. Product-specific listing systems

Phần generate listing không thể dùng một logic duy nhất cho mọi sản phẩm.

Mỗi product type phải có:

- product fit rules riêng
- template families riêng
- bullet buckets riêng
- description modules riêng
- backend assembly rules riêng
- reject rules riêng
- scale logic riêng

### 5.3. GPT-5 Mini vẫn ở lớp sau cùng

GPT-5 Mini vẫn chỉ được dùng sau bước:

- deterministic filtering
- keyword role assignment
- product-specific template selection

GPT chỉ rewrite và generate trong đúng khung của product type đã chọn.

---

## 6. Product model mới

App cần thêm một bảng cấu hình gọi là **Product Profile**.

Mỗi Product Profile phải mô tả:

- product_type
- product_fit_terms
- product_reject_terms
- title_template_families
- bullet_template_families
- description_modules
- backend_rules
- output_constraints
- scale_mode_support

---

## 7. Product profile: Mug

## 7.1. Vai trò

Mug phù hợp với:

- gift intent
- desk use
- daily routine use
- office humor
- short message design
- profession identity
- family recipient gift

## 7.2. Product fit terms

Ưu tiên các term như:

- mug
n- coffee mug
- coffee cup
- cup
- gift mug
- office mug

## 7.3. Reject / giảm điểm

Giảm điểm mạnh nếu term nghiêng sang:

- shirt
- blanket
- poster
- tumbler
- bottle
- slippers
- basket

## 7.4. Title template families

Ví dụ:

- `[Angle] [JobTitle] Coffee Mug`
- `[RecipientRole] Mug Gift`
- `Personalized [RecipientRole] Coffee Mug`
- `[Angle] Coffee Cup for [Audience]`

## 7.5. Bullet buckets

- recipient / audience
- gift occasion
- humor / style
- daily use / desk use
- emotional identity

---

## 8. Product profile: Shirt

## 8.1. Vai trò

Shirt phù hợp với:

- wearable identity
- slogan-based design
- profession pride
- group / team identity
- event / holiday / awareness use

## 8.2. Product fit terms

Ưu tiên các term như:

- shirt
- t shirt
- tee
- tshirt
- apparel
- outfit
- gift shirt

## 8.3. Reject / giảm điểm

Giảm điểm nếu term nghiêng sang:

- mug
- coffee cup
- poster
- blanket
- wall art
- home decor

## 8.4. Title template families

Ví dụ:

- `[Angle] [JobTitle] Shirt`
- `[RecipientRole] Gift T-Shirt`
- `Personalized [RecipientRole] Tee`
- `[Profession Identity] Graphic Shirt`

## 8.5. Bullet buckets

- audience / wearer
- gift occasion
- fit / comfort / casual use
- message / identity angle
- event / daily wear context

## 8.6. Lưu ý

Shirt cần template wording khác mug vì buyer expectation khác, và listing phải làm rõ yếu tố mặc / sử dụng / gifting trong bối cảnh apparel.

---

## 9. Product profile: Poster

## 9.1. Vai trò

Poster phù hợp với:

- wall art
- room decor
- typography art
- motivational / profession decor
- personalized room gift
- identity display

## 9.2. Product fit terms

Ưu tiên các term như:

- poster
- wall art
- print
- decor
- room decor
- office decor
- framed print
- art print

## 9.3. Reject / giảm điểm

Giảm điểm nếu term nghiêng sang:

- mug
- shirt
- blanket
- tumbler
- apparel
- kitchenware

## 9.4. Title template families

Ví dụ:

- `[Angle] [RecipientRole] Poster`
- `[JobTitle] Wall Art Print`
- `Personalized [Name] Poster Gift`
- `[Style] Office Decor Poster`

## 9.5. Bullet buckets

- room / placement context
- recipient / audience
- style / decor angle
- gift occasion
- display value / identity connection

## 9.6. Lưu ý

Poster cần hệ template thiên về decor, room fit, wall display và visual style hơn là daily-use wording.

---

## 10. Product profile: Blanket

## 10.1. Vai trò

Blanket phù hợp với:

- cozy gift
- family gift
- comfort / home use
- sentimental personalized gift
- seasonal / comfort-oriented use

## 10.2. Product fit terms

Ưu tiên các term như:

- blanket
- throw blanket
- fleece blanket
- cozy blanket
- personalized blanket
- gift blanket

## 10.3. Reject / giảm điểm

Giảm điểm nếu term nghiêng sang:

- mug
- poster
- shirt
- wall art
- apparel
- cup
n- office desk item

## 10.4. Title template families

Ví dụ:

- `Personalized [RecipientRole] Blanket`
- `[Angle] Throw Blanket Gift for [Audience]`
- `[Name] Cozy Blanket Gift`
- `[Relationship] Blanket for Home Comfort`

## 10.5. Bullet buckets

- recipient / audience
- comfort / home use
- gift occasion
- sentimental angle
- seasonal / cozy context

## 10.6. Lưu ý

Blanket cần language nghiêng về comfort, softness, gifting, home use, chứ không nên reuse wording của mug hoặc poster.

---

## 11. Relevance scoring phải được mở rộng theo product type

Ở bản cũ, relevance chủ yếu dựa vào:

- product fit
- mode fit
- niche fit

Bản mới phải tách thành:

```text
Relevance Score =
  Product Type Fit
+ Mode Fit
+ Niche Fit
+ Phrase Clarity
```

Trong đó **Product Type Fit** là biến số rất quan trọng.

Ví dụ:

- term `coffee mug` rất mạnh cho Mug, nhưng phải bị giảm mạnh cho Shirt, Poster, Blanket
- term `wall art` mạnh cho Poster, nhưng không nên đẩy vào Mug
- term `personalized blanket` mạnh cho Blanket, nhưng không nên reuse sang Shirt

---

## 12. Role assignment vẫn dùng chung, nhưng phải có product override

App vẫn gán keyword vào 5 role chính:

- title
- bullet
- description
- backend
- reject

Tuy nhiên, phải cho phép **product-specific override rules**.

Ví dụ:

- `office decor` có thể là bullet/title-support tốt cho Poster, nhưng chỉ là weak support cho Mug
- `coffee cup` có thể là title support tốt cho Mug, nhưng reject cho Poster
- `graphic tee` có thể là title support tốt cho Shirt, nhưng reject cho Blanket

---

## 13. Template system mới: product-specific families

Bản nâng cấp phải đổi từ “8 title families chung” sang hệ thống:

```text
Mode-specific + Product-specific template families
```

### 13.1. Ví dụ cấu trúc family key

- mug_jobtitle_office_humor_v1
- mug_name_personalized_family_v1
- shirt_jobtitle_identity_v1
- shirt_name_personalized_gift_v1
- poster_jobtitle_office_decor_v1
- poster_name_personalized_wall_art_v1
- blanket_name_sentimental_gift_v1
- blanket_jobtitle_niche_identity_v1

### 13.2. Ý nghĩa

Template family không chỉ phụ thuộc vào mode nữa, mà còn phụ thuộc product type.

---

## 14. Bullet system mới: product-specific buckets

App không nên dùng 1 bộ 5 bullet buckets y hệt nhau cho mọi sản phẩm.

Thay vào đó, mỗi product type nên có một biến thể riêng của 5 buckets.

### Mug buckets

- recipient
- occasion
- humor / style
- daily use / desk use
- emotional resonance

### Shirt buckets

- wearer / audience
- gift / occasion
- style / message
- wear context
- identity / pride

### Poster buckets

- decor / room fit
- audience / recipient
- visual style
- gifting use
- wall display identity

### Blanket buckets

- recipient
- comfort use
- gift occasion
- sentimental angle
- cozy / home context

---

## 15. Description system mới: product modules

Mỗi product type cần description modules riêng.

### Mug description modules

- short product summary
- recipient fit
- humor / gift angle
- daily use
- support phrase

### Shirt description modules

- wearable identity summary
- audience fit
- message / profession / gift angle
- casual wear context
- support phrase

### Poster description modules

- wall art summary
- room / decor fit
- style statement
- gifting context
- support phrase

### Blanket description modules

- comfort gift summary
- recipient fit
- sentimental / cozy angle
- home use context
- support phrase

---

## 16. Backend assembly phải có product filter

Backend search terms không thể dùng chung một logic từ Mug sang các sản phẩm khác.

App phải:

- giữ synonym phù hợp product type
- loại term của product khác
- assemble backend riêng cho từng product

Ví dụ:

- Mug backend có thể chứa `coffee mug`, `coffee cup`, `office mug`
- Shirt backend có thể chứa `t shirt`, `tee`, `graphic tee`
- Poster backend có thể chứa `wall art`, `print`, `office decor poster`
- Blanket backend có thể chứa `throw blanket`, `cozy blanket`, `gift blanket`

---

## 17. Batch scale system phải thêm product dimension

Ở bản cũ, listing unit gồm:

- mode
- customer_need
- entity_value
- template_family
- keyword map
- primary_angle

Bản mới phải thêm:

- product_type
- product_profile_id
- product-specific constraint set

### 17.1. Listing unit mới

```json
{
  "listing_unit_id": "teacher_poster_001",
  "mode": "job_title",
  "product_type": "poster",
  "customer_need": "teacher gifts",
  "entity_value": "Teacher",
  "template_family": "poster_jobtitle_office_decor_v1",
  "primary_angle": "profession pride",
  "keyword_map_id": "..."
}
```

### 17.2. Batch generation input

App phải cho phép chọn:

- mode
- product type
- customer need
- entity list (job titles hoặc names)
- template family
- number of variations

---

## 18. UI nâng cấp

## 18.1. Screen Setup

Thêm trường bắt buộc:

- Product Type

Các giá trị:

- Mug
- Shirt
- Poster
- Blanket

## 18.2. Screen Analysis

App phải hiển thị thêm:

- product fit score
- product-specific rejects
- product-specific template recommendations

## 18.3. Screen Listing

App phải cho phép switch product type để xem:

- title families khả dụng
- bullet bucket structure
- description modules
- backend assembly preview

## 18.4. Screen Batch Scale

App phải cho phép batch generation theo tổ hợp:

- mode + product type + niche + entity list

---

## 19. Export format mới

Batch export phải thêm các cột:

- product_type
- product_profile_id
- template_family
- variation_type
- keyword_map_id
- primary_angle
- primary_title_keyword
- secondary_title_keyword

Ví dụ output columns:

- mode
- product_type
- customer_need
- entity_value
- template_family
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

## 20. Cách dùng GPT-5 Mini trong hệ multi-product

GPT-5 Mini phải được gọi với context đầy đủ hơn:

- mode
- product_type
- customer_need
- entity_value
- primary_angle
- keyword map
- template_family
- allowed variation type
- product-specific constraints

GPT chỉ được:

- rewrite trong product-specific template
- cải thiện độ tự nhiên
- tạo variation trong giới hạn product profile

GPT không được:

- kéo từ của product khác vào
- biến poster thành mug wording
- biến blanket thành apparel wording
- tự ý thêm keyword ngoài shortlist đã lọc

---

## 21. Quy trình đầy đủ của bản multi-product

### Giai đoạn 1: Data and analysis core

- parse Google Sheets
- đọc Customer Need tabs
- xếp hạng niches
- chấm điểm search terms
- tạo keyword map chung

### Giai đoạn 2: Product-specific interpretation

- áp Product Profile
- tính product fit
- chạy product-specific overrides
- phân vai keyword theo product context

### Giai đoạn 3: Template selection

- chọn template family theo mode + product type + angle
- chọn bullet bucket family
- chọn description modules
- chọn backend assembly rules

### Giai đoạn 4: GPT generation

- semantic validation
- rewrite trong đúng family
- sinh variations có kiểm soát

### Giai đoạn 5: Batch scale

- upload / paste entity list
- sinh listing units
- chạy dedupe
- export batch

---

## 22. Những gì cần sửa trong codebase hiện tại

Antigravity nên nâng cấp các phần sau:

### New

- `js/product-profiles.js`  
  Định nghĩa product profiles cho Mug, Shirt, Poster, Blanket.

- `js/product-template-system.js`  
  Quản lý product-specific title families, bullet buckets, description modules, backend rules.

### Modify

- `js/template-system.js`  
  Đổi từ template family chung sang mode + product specific family.

- `js/batch-generator.js`  
  Thêm `product_type`, `product_profile`, `variation_type`, product-specific dedupe logic.

- `js/ai-generator.js`  
  Thêm product-specific prompt context và hard constraints.

- `js/state.js`  
  Thêm `selectedProductType`, `productProfile`, `productTemplateFamily`.

- `js/ui/screen-setup.js`  
  Thêm dropdown Product Type.

- `js/ui/screen-analysis.js`  
  Hiển thị product fit score, product-specific keyword role recommendations.

- `js/ui/screen-listing.js`  
  Hiển thị product-specific template choices.

- `js/ui/screen-batch.js`  
  Batch theo mode + product type.

- `js/exporter.js`  
  Export thêm product_type và template metadata.

---

## 23. Ràng buộc chất lượng

Bản nâng cấp phải đảm bảo:

- keyword intelligence vẫn trace được về dữ liệu POE
- mọi product-specific logic đều minh bạch
- output của từng product type không lẫn wording của product khác
- GPT không được override deterministic shortlist
- template selection phải bám product profile
- batch output phải có duplicate control theo từng product type

---

## 24. Prompt tóm tắt cho Antigravity

Upgrade the existing Amazon POD keyword intelligence app into a **multi-product system**.

Current data model remains the same:
- Google Sheets as the main source
- each tab = one Customer Need
- each row = one Search Term
- raw metrics from POE include search volume, growth, click share, search conversion, and top clicked products
- two data modes already exist: JobTitle and Name

New requirement:
- add a third dimension: **Product Type**
- support these product types:
  - Mug
  - Shirt
  - Poster
  - Blanket

Architecture requirements:
- keep one shared keyword intelligence core
- add product-specific profiles
- add product-specific title template families
- add product-specific bullet buckets
- add product-specific description modules
- add product-specific backend assembly rules
- add product-specific reject rules and product-fit scoring
- keep GPT-5 Mini after deterministic filtering only
- never allow GPT to pull keywords from another product context
- support batch scale by mode + product type + customer need + entity list
- export structured multi-product outputs

Important constraints:
- do not pretend Amazon gives separate title/bullet/backend rules per product
- treat POE metrics as raw marketplace evidence
- keep all product-specific rules transparent and auditable
- keep outputs traceable to keyword map, product profile, and template family

---

## 25. Kết luận

Bản nâng cấp multi-product này cho phép app phát triển từ một công cụ tối ưu listing cho Mug thành một **POD keyword intelligence platform** dùng cho nhiều sản phẩm.

Hướng đúng là:

- dùng chung một lõi POE keyword intelligence
- tách riêng listing logic theo product type
- giữ riêng template families, bullet systems, description modules, và backend rules theo từng sản phẩm
- scale theo `mode + customer need + product type + entity list`

Đây là cách an toàn nhất để mở rộng sang Shirt, Poster và Blanket mà vẫn giữ logic dữ liệu chặt chẽ, không bịa, và phù hợp với workflow POD dài hạn.
