# PATCH — Scoring + Field Assignment Logic (Final)

## 1. Mục tiêu

Phần này định nghĩa logic chấm điểm keyword và phân bổ keyword vào các field của listing theo hướng **deterministic trước, AI sau**.

Mục tiêu là giữ đúng nguyên tắc đã chốt:

- Title bám keyword chính.
- Bullet mở rộng buyer intent.
- Description hỗ trợ ngữ nghĩa và ngữ cảnh.
- Backend tận dụng phần còn lại còn giá trị index.

---

## 2. Nguyên tắc tổng

### 2.1. Relevance là gate đầu tiên

Mọi keyword phải qua cổng `relevance` trước khi được xét sâu hơn.

Nếu keyword không đủ liên quan với:

- product type,
- mode hiện tại (`job_title` hoặc `name`),
- niche/customer need,

thì không được đưa vào title, bullet, description hay backend.

### 2.2. Deterministic layer quyết định shortlist

AI không được tự ý kéo keyword ngoài shortlist vào listing.

AI chỉ được:

- viết lại cho tự nhiên hơn,
- sắp xếp câu chữ,
- chọn cách diễn đạt phù hợp hơn,
- nhưng không phá chiến lược keyword đã được deterministic layer chốt.

---

## 3. Normalize metrics

Các metric gốc từ POE cần được normalize về thang 0–1.

### 3.1. Các metric normalize

- `rel` = relevance
- `vol` = normalized search volume
- `click` = normalized click share
- `conv` = normalized conversion rate
- `trend` = normalized growth signal
- `intent` = intent score
- `syn` = synonym / novelty value

### 3.2. Intent score

Intent score có thể được tính từ các nhóm intent như:

- `product_query`
- `role_query`
- `personalization_query`
- `audience_query`
- `gift_query`
- `style_query`

Mode modifier chỉ là **bonus nhỏ**, không được mạnh tới mức cứu một keyword relevance thấp.

### 3.3. Synonym / novelty value

`syn` chỉ dùng mạnh cho backend.

Mục tiêu là ưu tiên các term còn bổ sung index tốt, thay vì lặp lại quá nhiều token đã có trong title và bullets.

---

## 4. Năm loại score

Mỗi keyword có 5 score chính:

```text
keyword_score = rel*0.40 + vol*0.20 + click*0.15 + conv*0.20 + trend*0.05

title_score   = rel*0.45 + vol*0.20 + conv*0.25 + click*0.10
bullet_score  = rel*0.30 + vol*0.20 + click*0.20 + intent*0.25 + trend*0.05
backend_score = rel*0.35 + syn*0.25 + vol*0.15 + trend*0.05 + click*0.10 + conv*0.10

general_score = rel*0.40 + vol*0.25 + click*0.15 + conv*0.20
```

### 4.1. Ý nghĩa từng score

- `keyword_score`: dùng cho ranking tổng quan / niche ranking.
- `title_score`: dùng để chọn candidate cho title.
- `bullet_score`: dùng để chọn keyword support cho bullet points.
- `backend_score`: dùng để chọn backend search terms.
- `general_score`: dùng cho description support và các trường hợp trung tính.

---

## 5. Rule valid pool

Trước khi phân field, app phải tạo `valid_pool`.

### 5.1. Điều kiện tối thiểu

Keyword chỉ vào `valid_pool` khi:

- relevance đạt ngưỡng tối thiểu,
- không phải noise phrase,
- không phải phrase lỗi hoặc lặp vô nghĩa,
- không bị fail bởi mode mismatch,
- không bị fail bởi product mismatch.

### 5.2. Gợi ý ngưỡng

- hard reject nếu `relevance < 0.40`
- strong candidate khi `relevance >= 0.70`

Ngưỡng này có thể tinh chỉnh, nhưng phải giữ nguyên nguyên tắc: **relevance là gate đầu tiên**.

---

## 6. Phân bổ field

Field assignment phải làm theo thứ tự từ trên xuống dưới.

Keyword đã gán cho field ưu tiên cao hơn thì không tiếp tục đi xuống field dưới, trừ khi hệ thống cố ý giữ một bản normalized token để so sánh duplicate.

### 6.1. TITLE

Title phải lấy từ pool tốt nhất.

#### Điều kiện

- từ `valid_pool`
- `relevance >= 0.70`
- `title_score >= 0.40`

#### Cách chọn

- sort theo `title_score DESC`
- chọn **1 primary keyword**
- chọn thêm tối đa **1–2 support phrases** nếu thật sự cần
- không dùng cách hiểu máy móc là nhét `max 5 keywords` vào title

#### Rule nội dung

Title ưu tiên:

1. primary keyword
2. entity
3. product type
4. occasion hoặc angle nếu còn chỗ

Title không được nhồi quá nhiều phrase gần nghĩa.

### 6.2. BULLET

Bullet dùng pool còn lại sau title.

#### Điều kiện

- chưa được gán vào title
- `relevance >= 0.50`
- `bullet_score >= 0.30`

#### Cách chọn

- sort theo `bullet_score DESC`
- chọn các keyword/cụm có buyer intent rõ
- ưu tiên audience, recipient, occasion, gift-use-case, humor style, relationship
- không cần lấy đủ 10 nếu pool tốt không nhiều

#### Rule nội dung

Bullets nên phân tán keyword cluster theo lợi ích thay vì lặp lại cùng một phrase.

### 6.3. DESCRIPTION

Description dùng pool còn lại sau bullet.

#### Điều kiện

- chưa được gán cho title hoặc bullet
- không cần threshold cứng như title/bullet
- nhưng vẫn phải đạt ngưỡng mềm về relevance / quality

#### Cách chọn

- sort theo `general_score DESC`
- chỉ lấy những term còn hữu ích cho ngữ cảnh mô tả
- không lấy mọi term còn thừa chỉ vì còn chỗ

#### Rule nội dung

Description là field mềm, nhưng vẫn phải tự nhiên và đúng ngữ cảnh sản phẩm.

### 6.4. BACKEND

Backend dùng phần còn lại sau title, bullet, description.

#### Điều kiện

- chưa được gán ở field trên
- vẫn còn relevance đạt mức tối thiểu
- có novelty / synonym value hoặc bổ sung index hữu ích

#### Cách chọn

- recalculate hoặc sort theo `backend_score DESC`
- dedupe token / stem gần giống
- loại term trùng lặp quá mức với title và bullet
- build chuỗi backend đến khi đạt `<= 249 bytes`

#### Rule nội dung

Backend là nơi tận dụng phần còn lại **có giá trị**, không phải bãi chứa toàn bộ keyword thừa.

---

## 7. Percentile rule

Percentile có thể dùng như tín hiệu phụ, không nên là luật cứng duy nhất.

### Rule khuyến nghị

- `top 15%` chỉ nên là cap tham khảo cho title candidate pool
- `top 25%` chỉ nên là cap tham khảo cho bullet/description candidate pool

Không được để percentile override logic nghiệp vụ.

Ví dụ:

- pool rất nhỏ thì percentile không có nhiều ý nghĩa,
- pool rất lớn thì vẫn phải ưu tiên keyword hợp logic chứ không chỉ top % máy móc.

---

## 8. Duplicate và deconflict

Trước khi xuất listing, app phải deconflict keyword giữa các field.

### Rule

- tránh lặp lại cùng phrase quá dày giữa title, bullets, description, backend
- cho phép lặp có kiểm soát với primary keyword nếu cần SEO/readability
- cấm lặp vô nghĩa kiểu token stuffing
- chạy phrase normalization để tránh lỗi như `mug mug`

---

## 9. Pseudocode

```python
valid_pool = [kw for kw in all_keywords if kw.relevance >= 0.40 and kw.is_valid]

title_candidates = [kw for kw in valid_pool if kw.relevance >= 0.70 and kw.title_score >= 0.40]
title_candidates.sort(key=lambda x: x.title_score, reverse=True)
selected_title = pick_title_keywords(title_candidates, max_support=2)

remaining_after_title = exclude_assigned(valid_pool, selected_title)

bullet_candidates = [kw for kw in remaining_after_title if kw.relevance >= 0.50 and kw.bullet_score >= 0.30]
bullet_candidates.sort(key=lambda x: x.bullet_score, reverse=True)
selected_bullets = pick_bullet_keywords(bullet_candidates)

remaining_after_bullet = exclude_assigned(remaining_after_title, selected_bullets)

description_candidates = [kw for kw in remaining_after_bullet if kw.relevance >= 0.40]
description_candidates.sort(key=lambda x: x.general_score, reverse=True)
selected_description = pick_description_keywords(description_candidates)

remaining_after_description = exclude_assigned(remaining_after_bullet, selected_description)

backend_candidates = [kw for kw in remaining_after_description if kw.relevance >= 0.40]
backend_candidates.sort(key=lambda x: x.backend_score, reverse=True)
selected_backend = build_backend_terms(backend_candidates, byte_cap=249)
```

---

## 10. Kết luận chốt

Logic đúng không phải là:

- title nhét tối đa 5 keyword,
- description không cần lọc gì,
- backend chứa tất cả phần thừa.

Logic đúng là:

- title lấy keyword mạnh nhất và rất ít support,
- bullet lấy intent-support pool,
- description lấy phần còn hữu ích và còn tự nhiên,
- backend lấy phần còn lại nhưng vẫn phải relevant, novel, deduped và fit 249 bytes.
