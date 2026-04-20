# PATCH — Sửa riêng cho Title, Search Terms, Bullet Points

## 1. Mục tiêu

File này chỉ dùng để sửa riêng 3 phần:

- Title
- Search Terms
- Bullet Points

Mục tiêu là làm output bám đúng logic đã chốt:

- Title không nhồi nhiều phrase gần nghĩa.
- Search Terms không lặp lại máy móc với Title.
- Bullet Points ưu tiên benefit + readability, không nhồi keyword quá dày.

---

## 2. Title — Rule sửa

### Logic đúng

Title phải:

- bám 1 primary keyword chính,
- có entity hoặc placeholder nếu cần,
- có product type,
- có angle/occasion nếu còn chỗ,
- chỉ cần **1 version duy nhất** do `gpt-5.4-mini` generate.

### Không được làm

Không dùng kiểu title như:

- nhét 2–4 phrase gần nghĩa,
- lặp lại `funny coffee mug`, `funny mugs`, `coffee mugs` trong cùng một title,
- để placeholder chen vào câu một cách gượng ép.

### Template đúng

```text
[Entity/Placeholder] [Core Phrase] [Product Type]
```

hoặc

```text
[Core Phrase] [Product Type] for [Entity/Placeholder]
```

### Ví dụ sửa

#### Sai

```text
Funny Coffee Mugs for Women and Men, Funny Coffee Mug for Men, Funny Work Mugs, {ENTITY} Running On Chaos Ceramic Mug
```

#### Đúng hơn

```text
Funny {ENTITY} Running on Chaos Coffee Mug
```

#### Đúng hơn nữa nếu cần work-humor rõ hơn

```text
Running on Chaos Funny Work Coffee Mug for {ENTITY}
```

---

## 3. Search Terms — Rule sửa

### Logic đúng

Search Terms là backend terms của từng bundle.

Search Terms chỉ nên chứa:

- synonym,
- alternate phrasing,
- modifier còn sót,
- buyer-intent terms chưa dùng,
- các product-related terms còn giá trị bổ sung index.

### Rule bắt buộc

- Không copy nguyên title sang search terms.
- Không lặp exact phrase hoặc near-duplicate phrase quá nhiều.
- Không lặp dày các token như `mug`, `mugs`, `coffee mug`, `funny mug`, `funny cup` nếu title đã cover rồi.
- Chỉ giữ product keyword nếu nó còn bổ sung index thực sự.
- Cap `<= 249 bytes` khi export.

### Cách nghĩ đúng

Search Terms không phải là nơi nhét toàn bộ phần keyword thừa.

Search Terms là phần còn lại **có giá trị** sau khi title, bullets, description đã lấy phần quan trọng.

### Ví dụ sai

```text
coffee mugs with sayings coffee cup funny cool mugs for men weird coffee mugs weird mugs funny cup
```

Lỗi:

- trùng nặng với title,
- lặp nhiều phrase cùng họ nghĩa,
- thiếu tính bổ sung index thực sự.

### Ví dụ sửa tốt hơn

```text
office humor gift coworker gift sarcastic desk cup novelty drinkware chaos quote gag present ceramic desk gift
```

### Rule chọn backend/search terms

1. Loại bỏ term đã xuất hiện rõ trong title.
2. Loại bỏ near-duplicate stem/token.
3. Giữ lại intent modifiers và alternate phrasing còn thiếu.
4. Thêm product-related term chỉ khi có giá trị index bổ sung.
5. Build chuỗi đến khi đạt giới hạn byte.

---

## 4. Bullet Points — Rule sửa

### Logic đúng

Bullet Points phải bám vào:

- đối tượng nhận,
- ngữ cảnh sử dụng,
- angle của quote/design,
- product facts,
- lý do mua quà / sử dụng.

### Không được làm

Không nên:

- nhét quá nhiều exact-match phrases vào mỗi bullet,
- lặp đi lặp lại `funny coffee mugs`, `funny mug`, `coffee cup`, `mugs for adults`, `mugs for men` ở cả 5 bullets,
- biến bullet thành search terms mở rộng.

### Rule viết đúng

- Mỗi bullet chỉ nên có tối đa 1 keyword support chính.
- Phần còn lại phải ưu tiên readability và buyer benefit.
- Các bullet phải phân vai rõ: use case, gift intent, product facts, humor/design angle, everyday appeal.

### Bộ bullet hiện tại có vấn đề gì

Các bullet cũ đúng ở cấu trúc, nhưng đang lặp keyword hơi dày và có vài phrase nghe giống backend/search terms hơn là copy bán hàng tự nhiên.

### Bản rewrite khuyến nghị

#### Bullet 1 — Use case

```text
WORKDAY RELIEF - A light and relatable design that adds humor to morning coffee, desk setups, and daily routines at work or at home.
```

#### Bullet 2 — Gift intent

```text
THOUGHTFUL GIFT - A fun choice for birthdays, office parties, holiday exchanges, and thank-you moments for coworkers, teammates, and friends who enjoy playful humor.
```

#### Bullet 3 — Product facts

```text
DAILY DURABILITY - Designed as an everyday ceramic mug with a comfortable handle and easy-to-hold shape for coffee, tea, cocoa, and other favorite drinks.
```

#### Bullet 4 — Humor angle

```text
BOLD OFFICE HUMOR - The Running On Chaos message gives this mug a witty, easy-to-read look that stands out without feeling too loud or overdone.
```

#### Bullet 5 — Everyday appeal

```text
EASY FAVORITE - A cheerful addition to any desk, kitchen, or break room and a simple way to give someone a useful gift with a fun personality.
```

---

## 5. Rule chốt cho dev

### Title

- 1 primary keyword
- 1 title version duy nhất
- không nhồi nhiều phrase gần nghĩa

### Search Terms

- phần còn lại có giá trị
- không lặp title
- không lặp token/stem quá mức
- chỉ giữ product terms nếu còn bổ sung index

### Bullet Points

- benefit-focused
- readable trước, SEO sau
- 1 keyword support chính mỗi bullet
- phân vai rõ giữa 5 bullets

---

## 6. Kết luận

Nếu output hiện tại bị lỗi, thứ tự sửa nên là:

1. sửa title trước để bỏ keyword stuffing,
2. sửa search terms để loại overlap với title,
3. sửa bullets để giảm exact-match phrase repetition.
