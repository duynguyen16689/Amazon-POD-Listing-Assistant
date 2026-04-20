# PATCH — Settings Config SSOT cho ứng dụng web

## 1. Mục tiêu

Tất cả các settings quan trọng của ứng dụng web phải được tách ra khỏi code và lưu trong **file config JSON** để làm **single source of truth (SSOT)**.

Mục tiêu của patch này là:

- cho phép chỉnh settings trên GUI,
- load settings từ file config khi app web khởi động,
- lưu lại settings mới vào đúng file config khi user chỉnh sửa,
- giúp prompt, generation rules, template settings và các option vận hành không bị hardcode trong source code.

---

## 2. Rule bắt buộc

### Rule 1 — Config phải là SSOT

Các settings sau **không được hardcode rải rác trong code** mà phải nằm trong file config:

- prompt gọi GPT để tạo bundle,
- prompt tạo `quote template families`,
- số lượng template families mặc định,
- mode generate,
- rule về uniqueness,
- title/search terms/bullets settings,
- model settings,
- temperature/top_p/max_tokens nếu có,
- feature flags và UI options nếu liên quan đến generation pipeline.

### Rule 2 — GUI phải load từ config

Khi ứng dụng web mở lên, hệ thống phải đọc file config hiện tại và đổ toàn bộ giá trị vào GUI.

Điều này đảm bảo user luôn nhìn thấy đúng trạng thái config đang có hiệu lực.

### Rule 3 — GUI phải lưu ngược về config

Khi user chỉnh sửa settings trong GUI và bấm Save/Apply, hệ thống phải ghi ngược các giá trị đó vào file config JSON.

Không được chỉ lưu trong memory/session tạm thời.

### Rule 4 — Không duplicate nguồn config

Không được để cùng một setting xuất hiện ở nhiều nơi như:

- hardcoded trong frontend,
- hardcoded trong backend,
- thêm một bản khác trong JS constant,
- thêm một bản khác trong prompt builder.

Chỉ được có **một nguồn chuẩn** là file config.

---

## 3. Lý do cần làm

Hiện tại các phần như prompt tạo bundle, prompt tạo 5 template families, và generation rules là những thứ cần được chỉnh sửa theo thời gian.

Nếu các giá trị này bị hardcode trong codebase, việc update sẽ khó, dễ lệch giữa frontend và backend, và không đảm bảo SSOT.

Đưa chúng vào config JSON sẽ giúp:

- dễ chỉnh trên GUI,
- dễ version control,
- dễ debug,
- dễ rollout rule mới,
- dễ đảm bảo toàn bộ app đang dùng cùng một bộ settings.

---

## 4. Những gì phải đưa vào config

Ví dụ các nhóm config nên có:

### 4.1 Generation prompts

- `bundle_generation_prompt`
- `quote_family_generation_prompt`
- `final_quote_rewrite_prompt`
- `title_generation_prompt`
- `bullets_generation_prompt`
- `description_generation_prompt`
- `image_prompt_generation_prompt`

### 4.2 Quote settings

- `quote_mode`
- `quote_family_count`
- `require_unique_final_quote_in_batch`
- `allow_reuse_quote_family`
- `max_family_reuse_per_batch`
- `quote_length_preference`

### 4.3 Listing settings

- `title_primary_keyword_rule`
- `search_terms_max_bytes`
- `bullets_style_rule`
- `description_style_rule`

### 4.4 Model settings

- `model_bundle_generation`
- `model_quote_generation`
- `model_listing_generation`
- `temperature`
- `top_p`
- `max_tokens`

### 4.5 UI / workflow settings

- `default_mode`
- `autosave_enabled`
- `show_advanced_settings`
- `batch_size_limit`

---

## 5. Workflow đúng

### App startup

1. Backend đọc file config JSON.
2. Backend expose config này cho frontend qua API hoặc server render.
3. GUI load toàn bộ settings hiện tại vào các form fields.

### User edit settings

1. User chỉnh prompt hoặc setting trên GUI.
2. User bấm Save/Apply.
3. Frontend gửi payload mới về backend.
4. Backend validate dữ liệu.
5. Backend ghi dữ liệu xuống đúng file config JSON.
6. Từ thời điểm đó, config mới trở thành config có hiệu lực.

### Lần mở app sau

1. App đọc lại chính file config đó.
2. GUI hiển thị đúng các giá trị đã lưu trước đó.

---

## 6. Yêu cầu implementation

### Backend

Backend phải có một config service thống nhất, ví dụ:

- `loadConfig()`
- `saveConfig()`
- `validateConfig()`
- `getEffectiveConfig()`

Mọi module generation phải đọc settings từ config service này, không tự giữ bản copy riêng.

### Frontend

Frontend GUI phải:

- render form từ config hiện tại,
- cho phép edit các field quan trọng,
- submit về backend để save,
- reload hoặc refresh state sau khi save thành công.

### Validation

Khi save config, backend phải validate:

- field bắt buộc,
- kiểu dữ liệu,
- giới hạn số,
- prompt không rỗng nếu field đó là required,
- config keys hợp lệ.

Nếu invalid thì không được ghi file.

---

## 7. Định dạng file config

File config nên dùng JSON để dễ đọc, dễ edit, dễ map vào GUI.

Ví dụ:

```json
{
  "prompts": {
    "bundle_generation_prompt": "...",
    "quote_family_generation_prompt": "Generate 5 quote template families...",
    "final_quote_rewrite_prompt": "Rewrite a bundle-specific final quote from the selected family..."
  },
  "quote": {
    "mode": "template-first",
    "quote_family_count": 5,
    "require_unique_final_quote_in_batch": true,
    "allow_reuse_quote_family": true,
    "max_family_reuse_per_batch": 4,
    "quote_length_preference": "short"
  },
  "listing": {
    "search_terms_max_bytes": 249,
    "bullets_style_rule": "benefit-first",
    "title_primary_keyword_rule": "single-primary-keyword"
  },
  "models": {
    "bundle_generation": "gpt-5.4-mini",
    "quote_generation": "gpt-5.4-mini",
    "listing_generation": "gpt-5.4-mini",
    "temperature": 0.7,
    "top_p": 1,
    "max_tokens": 1200
  },
  "ui": {
    "autosave_enabled": false,
    "show_advanced_settings": true,
    "batch_size_limit": 100
  }
}
```

---

## 8. Rule cho prompt settings

Các prompt như:

- prompt gọi GPT để tạo bundle,
- prompt tạo ra 5 template families,
- prompt rewrite final quote,
- prompt generate title/bullets/description,

phải nằm trong file config, không được hardcode trực tiếp trong business logic.

Lý do là các prompt này sẽ còn phải tinh chỉnh nhiều lần và cần một nơi duy nhất để quản trị.

Điều này cũng giúp đảm bảo khi user sửa prompt trên GUI thì toàn app sẽ dùng đúng prompt mới đó ngay sau khi save.

---

## 9. Rule SSOT

Cần chốt nguyên tắc sau:

```md
Config JSON là single source of truth cho toàn bộ settings có thể thay đổi của ứng dụng web.
GUI chỉ là lớp hiển thị và chỉnh sửa config.
Backend generation pipeline phải đọc từ config hiện hành, không đọc từ hardcoded constants rải rác trong codebase.
Mọi thay đổi từ GUI phải được persist trở lại file config JSON.
```

---

## 10. Kết quả mong muốn

Sau khi sửa:

- user mở app là thấy đúng config hiện tại,
- user chỉnh GUI xong có thể save lại,
- config được lưu bền vững trong file JSON,
- prompt và settings không còn bị hardcode phân tán,
- toàn bộ app dùng chung một nguồn config thống nhất,
- dễ bảo trì, dễ debug, dễ update về sau.
