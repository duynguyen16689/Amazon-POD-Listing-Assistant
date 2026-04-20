# PATCH — Hoàn chỉnh logic generate Listing Fields

## 1. Mục tiêu

Patch này dùng để sửa triệt để 4 phần của listing output:

- Title
- Bullet Points
- Description
- Search Terms

Mục tiêu là chấm dứt tình trạng:

- nhiều bundle có output gần như giống nhau,
- title bị lặp form hoặc chỉ thay placeholder,
- bullet points và description nghe generic,
- search terms bị keyword stuffing hoặc dùng chung cho mọi bundle,
- logic generate bị hardcode rải rác và khó kiểm soát.

---

## 2. Nguyên tắc gốc

### Rule 1 — Generate theo từng bundle

Mọi field sau phải được generate **riêng cho từng bundle**:

- `title`
- `bullet_points`
- `description`
- `search_terms`

Không được dùng một output chung rồi copy sang nhiều bundle chỉ với thay đổi nhỏ như thay `{ENTITY}`.

### Rule 2 — Reuse strategy, không reuse final output

Được phép reuse:

- strategy,
- prompt family,
- template family,
- style family,
- deterministic rules.

Không được reuse hàng loạt:

- final title,
- final bullets,
- final description,
- final search terms.

### Rule 3 — Bundle context là nguồn bắt buộc

Mỗi bundle phải có context riêng để generate listing fields, tối thiểu gồm:

- `entity`
- `mode`
- `niche`
- `angle`
- `tone`
- `product_type`
- `quote_family`
- `final_quote`
- `recipient_intent`
- `gift_intent`
- `use_case`

Nếu thiếu bundle context, không được generate final listing fields.

### Rule 4 — SSOT config

Toàn bộ prompt, rule và setting liên quan đến generation phải đọc từ file config JSON làm single source of truth.

Không được hardcode prompt/rule rải rác trong frontend và backend.

---

## 3. Workflow đúng

### Bước 1 — Chuẩn bị bundle context

Trước khi generate listing, hệ thống phải chốt được:

- quote family
- final quote
- product type
- niche
- angle
- tone
- entity/placeholder
- recipient intent
- use case

### Bước 2 — Generate listing fields theo bundle

Với từng bundle, gọi layer generate để tạo riêng:

- `title`
- `bullet_points`
- `description`
- `search_terms`

Không dùng kết quả của bundle trước làm final output cho bundle sau.

### Bước 3 — Validation

Sau khi generate xong, phải chạy validation cho từng field và validation chéo trong toàn batch.

Nếu field fail, phải regenerate field đó thay vì giữ output lỗi.

---

## 4. Title rules

### Mục tiêu

Title phải:

- bám 1 primary keyword chính,
- rõ product type,
- có context đủ để bán hàng,
- readable,
- không keyword stuffing,
- không lặp form hàng loạt giữa các bundle.

### Rule bắt buộc

- Mỗi bundle phải có `final_title` riêng.
- Không được dùng chung một title skeleton cho toàn batch rồi chỉ thay placeholder.
- Không nhồi nhiều phrase gần nghĩa như `funny coffee mug`, `funny mugs`, `coffee mugs` trong cùng một title.
- Chỉ dùng 1 primary keyword chính.
- Có thể reuse title strategy, nhưng không được reuse exact final title pattern cho toàn batch.

### Template đúng

```text
[Entity/Context] [Core Phrase] [Product Type]
```

hoặc

```text
[Core Phrase] [Product Type] for [Entity/Context]
```

### Hard fail nếu

- nhiều title trong batch giống nhau ngoài việc thay `{ENTITY}`,
- title lặp exact-match phrase family quá dày,
- title overlap quá nặng với search terms,
- title nghe như keyword dump.

---

## 5. Bullet Points rules

### Mục tiêu

Bullet Points phải bán hàng tự nhiên, readable và có phân vai rõ.

### Rule bắt buộc

- Mỗi bundle phải có 5 bullet points riêng.
- Bullet points không được copy từ bundle khác.
- Mỗi bullet chỉ nên có tối đa 1 keyword support chính.
- Ưu tiên buyer benefit và clarity, không biến bullet thành search term mở rộng.
- 5 bullets phải phân vai rõ.

### Phân vai khuyến nghị

- Bullet 1: use case / daily use
- Bullet 2: gift intent
- Bullet 3: product facts
- Bullet 4: humor/design angle
- Bullet 5: everyday appeal / easy gifting

### Hard fail nếu

- bullet points giống hoặc gần giống giữa nhiều bundle,
- lặp exact-match phrase quá dày,
- mọi bullet đều nhắc cùng một product keyword family,
- bullet nghe như backend keywords chứ không phải sales copy.

---

## 6. Description rules

### Mục tiêu

Description phải nối được quote, use case, gifting angle và product value thành một đoạn copy tự nhiên hơn bullets.

### Rule bắt buộc

- Mỗi bundle phải có description riêng.
- Description phải bám `final_quote` và context của bundle, không dùng một description generic cho mọi listing.
- Description phải readable trước, SEO sau.
- Không nhồi exact-match keyword lặp lại từ title và bullets.
- Phải nghe như commercial listing copy, không phải prompt dump hoặc keyword dump.

### Cấu trúc khuyến nghị

Description nên có:

1. hook ngắn dựa trên quote/design angle,
2. use case hoặc recipient fit,
3. gifting/value statement,
4. product usefulness hoặc everyday appeal.

### Hard fail nếu

- description giống nhau giữa các bundle,
- description chỉ thay `{ENTITY}` nhưng giữ nguyên toàn bộ form câu,
- nhồi keyword quá dày,
- không liên hệ gì tới final quote hoặc bundle angle.

---

## 7. Search Terms rules

### Mục tiêu

Search Terms phải là backend indexing layer bổ sung, không phải bản sao của title hoặc description.

### Rule bắt buộc

- Search Terms phải generate riêng cho từng bundle.
- Không được dùng global static string cho mọi listing.
- Không copy nguyên title sang search terms.
- Phải loại bỏ duplicate và near-duplicate token/stem.
- Phải cap ở `<= 249 bytes`.

### Cách build đúng

Ưu tiên lấy từ:

- recipient intent,
- gift intent,
- use case,
- alternate phrasing,
- niche modifiers,
- product-adjacent terms còn giá trị.

Không ưu tiên nhồi:

- `mug`
- `mugs`
- `coffee mug`
- `coffee cup`
- `funny mug`
- `funny cup`

nếu title đã cover rõ.

### Hard fail nếu

- mọi bundle có search terms giống nhau,
- trùng exact-match với bundle khác,
- lặp product-family tokens quá dày,
- overlap mạnh với title,
- trông như keyword stuffing.

---

## 8. Batch uniqueness rules

### Rule tổng quát

Trong cùng một batch, phải kiểm tra uniqueness cho cả 4 field:

- `title`
- `bullet_points`
- `description`
- `search_terms`

### Mức kiểm tra

- exact-match duplicate
- near-duplicate structure
- placeholder-only variation
- excessive phrase reuse

### Rule bắt buộc

Reject hoặc regenerate nếu:

- title chỉ khác placeholder,
- bullets giữ nguyên form và chỉ thay entity,
- description giữ nguyên toàn bộ khung câu,
- search terms trùng hoặc gần trùng trên diện rộng.

---

## 9. Validation service

Backend nên có validation layer riêng, ví dụ:

- `validateTitle(bundle, batch)`
- `validateBullets(bundle, batch)`
- `validateDescription(bundle, batch)`
- `validateSearchTerms(bundle, batch)`
- `validateListingUniqueness(batch)`

Các validator phải chạy sau generation và trước khi export/output ra GUI.

---

## 10. Config SSOT bắt buộc

Các phần sau phải nằm trong file config JSON và được load vào GUI:

- prompt generate title
- prompt generate bullet points
- prompt generate description
- prompt generate search terms
- uniqueness thresholds
- duplication rules
- byte limits
- model settings
- regeneration policy

Khi user sửa trong GUI và bấm save, backend phải ghi ngược lại file config JSON.

Lần mở app sau, GUI phải load đúng các giá trị đã lưu.

---

## 11. Rule cho dev

Dùng nguyên văn nếu cần:

```md
All listing fields must be generated per bundle, not reused as shared batch outputs.
A reusable strategy or template family is allowed, but final Title, Bullet Points, Description, and Search Terms must be bundle-specific.
Reject any batch where outputs are duplicated, near-duplicated, or only changed by placeholder replacement.

Required generation inputs per bundle:
- entity
- niche
- angle
- tone
- product_type
- quote_family
- final_quote
- recipient_intent
- gift_intent
- use_case

Required validation:
- exact duplicate check
- near-duplicate structure check
- placeholder-only variation check
- keyword stuffing check
- title/search-term overlap check
- search terms byte-limit check
```

---

## 12. Kết quả mong muốn

Sau khi sửa đúng patch này:

- title không còn giống nhau hàng loạt,
- bullets không còn generic copy,
- description bám đúng context từng bundle,
- search terms không còn dùng chung và không còn keyword stuffing,
- toàn bộ listing output đồng nhất về logic nhưng vẫn đủ khác nhau giữa các bundle,
- việc chỉnh prompt/rule về sau chỉ cần sửa trong config SSOT.
