# Amazon POD Keyword Intelligence App Spec

## 1. Mục tiêu

Ứng dụng này phục vụ trực tiếp cho hoạt động tối ưu sale hiện tại của người dùng trên Amazon, tập trung vào sản phẩm **Coffee Mug**.

Ứng dụng phải giúp:

- bám sát nhu cầu khách hàng Amazon theo từng keyword
- chọn đúng keyword cho title, bullet points, description, và backend search terms
- hỗ trợ tìm mẫu trên Amazon theo từng niche / Customer Need
- tạo nền dữ liệu tốt cho tối ưu listing và quảng cáo về sau

Ứng dụng phải dùng dữ liệu đã được lấy từ **Amazon Product Opportunity Explorer (POE)** và đã được người dùng tổng hợp vào **Google Sheets**.

---

## 2. Nguyên tắc bắt buộc

### 2.1. Phân biệt rõ giữa dữ liệu Amazon và logic ứng dụng

Phải tách rõ hai lớp:

1. **Dữ liệu / cấu trúc chính thức từ Amazon POE**
2. **Rule engine của ứng dụng** để biến dữ liệu đó thành quyết định keyword

Ứng dụng không được giả vờ rằng Amazon cung cấp sẵn rule “keyword nào vào title / bullet / backend”.
Amazon chỉ cung cấp dữ liệu hành vi tìm kiếm và mua hàng ở cấp niche / search term.
Việc phân loại keyword vào title, bullet, description, backend là **logic của ứng dụng**, nhưng phải được xây **chặt chẽ, minh bạch, deterministic, và bám sát dữ liệu POE**.

### 2.2. Không được dùng suy đoán mơ hồ

Mọi quyết định phân loại keyword phải có thể giải thích bằng:

- term nằm ở niche nào
- term có search volume bao nhiêu
- term có click share bao nhiêu
- term có search conversion rate bao nhiêu
- term có phù hợp với product type là coffee mug không
- term có phù hợp với mode đang chọn là JobTitle hay Name không

### 2.3. GPT-5 Mini không thay thế rule engine

GPT-5 Mini chỉ nên dùng cho:

- semantic review
- resolve ambiguity
- rewrite listing cho tự nhiên hơn
- generate title / bullets / description / backend string

GPT-5 Mini **không được tự ý bỏ qua scoring rules**.
Scoring, filtering, ranking, dedupe, role assignment phải do deterministic logic xử lý trước.

---

## 3. Bối cảnh dữ liệu hiện tại

Người dùng đã hoàn thành bước chuẩn bị dữ liệu như sau:

- đã lựa ra các **Customer Need** phù hợp từ POE
- đã tải report chi tiết của từng Customer Need
- trong mỗi report đã có các cột:
  - Search Term
  - Search Volume (Past 360 days)
  - Search Volume Growth (Past 90 days)
  - Search Volume Growth (Past 180 days)
  - Click Share (Past 360 days)
  - Search Conversion Rate (Past 360 days)
  - Top Clicked Product 1 / 2 / 3 (Title + ASIN)
- đã đưa dữ liệu của từng Customer Need lên Google Sheets
- mỗi **sheet tab = một Customer Need**
- đã chia thành 2 file Google Sheet lớn:
  - **JobTitle data**
  - **Name data**

Vì vậy, app không cần bắt đầu từ raw POE exports nữa.
App phải lấy **Google Sheets làm nguồn dữ liệu chính**.

---

## 4. Những gì đã được Amazon xác nhận về POE

Phần này là nền fact phải được app tôn trọng:

- POE tổ chức dữ liệu theo **niche**, và niche đại diện cho một **customer need**.
- Một niche là tập hợp các **customer search terms** và **products** đại diện cho một nhu cầu cụ thể.
- POE tạo niche bằng cách nhóm search terms theo các sản phẩm mà khách xem hoặc mua sau khi tìm kiếm.
- Mỗi niche có detail page với các phần như **Search Terms**, **Products**, **Insights**, **Trends**.
- Tab **Search Terms** cho biết top search terms trong niche, cùng với **search volume, click share, search conversion rate, top clicked products**.
- Amazon nói dữ liệu này có thể dùng để hiểu **customer intent**, phát hiện **product attributes / features** quan trọng với khách, và hỗ trợ tối ưu **product titles, descriptions, và ad campaigns**.
- Search terms và products có thể xuất hiện trong nhiều niches.

Phần này là cơ sở để thiết kế app.

---

## 5. Kết luận logic nền của app

Từ cấu trúc dữ liệu POE, ứng dụng phải theo đúng logic sau:

- **Customer Need / sheet name** = context của niche
- **Search Term row** = đơn vị phân tích keyword chính
- **Search Volume + Click Share + Search Conversion + Growth** = tín hiệu định lượng của term
- **Top Clicked Products** = dữ liệu đối chiếu để hiểu marketplace reality, đối thủ, và kiểu sản phẩm đang hút click

Nói ngắn gọn:

- niche cho biết **chiến trường**
- search term cho biết **ngôn ngữ khách hàng đang dùng**
- top clicked products cho biết **thị trường đang phản ứng với kiểu sản phẩm nào**

---

## 6. Phạm vi ứng dụng

Ứng dụng chỉ phục vụ trước mắt cho:

- **Product type: Coffee Mug**
- **2 mode dữ liệu lớn:**
  - JobTitle
  - Name

App phải cho người dùng chọn một mode tại một thời điểm để tránh lẫn logic.

---

## 7. Data source và input

## 7.1. Input source chính

App phải hỗ trợ một trong hai cách:

- nhập **Google Sheet URL**
- upload file **CSV/XLSX** export từ Google Sheet

## 7.2. Kiến trúc dữ liệu cần hiểu

### File 1: JobTitle

- mỗi tab là một Customer Need liên quan đến job title / workplace identity / profession / office humor

### File 2: Name

- mỗi tab là một Customer Need liên quan đến personalization / recipient role / family role / relationship gift

## 7.3. Mỗi row dữ liệu tối thiểu phải gồm

- customer_need (lấy từ tab name hoặc cột)
- search_term
- search_volume_360d
- growth_90d
- growth_180d
- click_share_360d
- search_conversion_360d
- top_clicked_product_1_title
- top_clicked_product_1_asin
- top_clicked_product_2_title
- top_clicked_product_2_asin
- top_clicked_product_3_title
- top_clicked_product_3_asin

---

## 8. Mục tiêu đầu ra của app

Khi user chọn mode JobTitle hoặc Name, app phải trả ra:

### 8.1. Keyword analysis

- keyword nào nên vào **title**
- keyword nào nên vào **bullet points**
- keyword nào nên vào **description**
- keyword nào nên vào **backend search terms**
- keyword nào phải **reject**
- vì sao term bị reject hoặc được chọn

### 8.2. Listing generation

- 3 title drafts
- 5 bullet points
- 1 description draft
- 1 backend search terms string

### 8.3. Niche / market insight

- niche nào mạnh hơn trong file đang dùng
- term nào có demand tốt
- term nào có click strength tốt
- term nào có conversion signal tốt
- term nào cho thấy angle rõ
- term nào cho thấy thị trường đang nghiêng về audience / occasion / style nào

---

## 9. Thiết kế logic phân tích: kiến trúc hai lớp

Ứng dụng phải có hai lớp rõ ràng.

### 9.1. Lớp 1: Deterministic analysis engine

Phụ trách:

- parse dữ liệu
- normalize dữ liệu
- scoring
- filtering
- dedupe
- classify role
- generate explanation data structure

### 9.2. Lớp 2: GPT-5 Mini reasoning + generation layer

Phụ trách:

- semantic validation term relevance
- grouping terms thành angle
- viết lại title cho tự nhiên
- viết bullet points rõ ý và đúng trọng tâm
- viết description mạch lạc
- sắp xếp backend search terms tốt hơn

Quy tắc bắt buộc:

- GPT-5 Mini chỉ được phép làm việc **sau khi deterministic layer đã lọc và chấm điểm xong**.
- GPT-5 Mini không được tự thêm term nằm ngoài shortlist trừ khi term đó là biến thể trực tiếp của shortlist term.

---

## 10. Bước tiền xử lý dữ liệu

## 10.1. Chuẩn hóa cột

App phải map được các tên cột thực tế từ sheet sang internal schema.

Ví dụ:

- Search Volume (Past 360 days) -> search_volume_360d
- Search Volume Growth (Past 90 days) -> growth_90d
- Search Volume Growth (Past 180 days) -> growth_180d
- Click Share (Past 360 days) -> click_share_360d
- Search Conversion Rate (Past 360 days) -> search_conversion_360d

## 10.2. Chuẩn hóa định dạng số

App phải:

- bỏ dấu phẩy trong số
- parse phần trăm về numeric format
- xử lý giá trị trống / null
- chuẩn hóa text search term về lowercase để phân tích nội bộ

## 10.3. Chuẩn hóa text search term

App phải chuẩn hóa:

- lowercase
- trim whitespace
- chuẩn hóa dấu cách kép
- giữ nguyên bản gốc để output nếu cần

## 10.4. Gắn metadata theo mode

Nếu user chọn file JobTitle, app gắn mode = `job_title`.
Nếu user chọn file Name, app gắn mode = `name`.

---

## 11. Các fact POE nào được phép dùng để ra quyết định

App được phép dựa vào các tín hiệu sau vì chúng tồn tại trực tiếp trong dữ liệu POE:

- Search Volume: phản ánh mức cầu tìm kiếm
- Search Volume Growth: phản ánh xu hướng tăng / giảm
- Click Share: phản ánh khả năng term dẫn tới click
- Search Conversion Rate: phản ánh mức tín hiệu mua sau tìm kiếm
- Top Clicked Products: phản ánh sản phẩm nào đang hấp thụ click nhiều trong term / niche context

App không được bịa thêm các metric như:

- keyword difficulty riêng của Amazon nếu sheet không có
- CPC nếu dữ liệu không có
- relevancy score của Amazon nếu Amazon không cung cấp

Nếu cần relevance score, app phải **tự tính nội bộ** và phải ghi rõ đó là **application-derived score**, không phải metric từ Amazon.

---

## 12. Logic tính relevance nội bộ

Vì Amazon không cung cấp relevance score sẵn cho từng search term, app phải tự tính relevance theo rules minh bạch.

## 12.1. Relevance với product type

Product type hiện tại là **Coffee Mug**.

Term được tăng điểm nếu chứa hoặc gắn chặt với:

- mug
- coffee mug
- coffee cup
- cup (khi context niche vẫn là coffee mug)
- gift-related phrase phù hợp với mug context

Term bị giảm điểm nếu nghiêng mạnh sang:

- tumbler
- bottle
- poster
- shirt
- slippers
- basket
- bath set
- các product type không phải mug

## 12.2. Relevance với mode JobTitle

Term được tăng điểm nếu thể hiện:

- nghề nghiệp
- vị trí công việc
- workplace identity
- office humor
- employee / boss / supervisor / coordinator / teacher / nurse / analyst / manager / specialist

Term bị giảm điểm nếu chỉ là family relationship hoặc personalization gift thuần.

## 12.3. Relevance với mode Name

Term được tăng điểm nếu thể hiện:

- custom
- initial
- personalized intent
- recipient role
- family role
- relationship gift
- name-friendly recipient structure

Term bị giảm điểm nếu quá nghề nghiệp hoặc không có chỗ để gắn tên / recipient identity.

## 12.4. Relevance với niche context

Vì mỗi tab là một Customer Need, search term phải được chấm thêm điểm nếu semantic gần với chính tên niche đó.

Ví dụ:

- sheet `boss mug` thì term liên quan tới boss, employee, work gift, office mug sẽ được tăng điểm
- sheet `mom mug` thì term liên quan tới mom, mother, gift for mom, family gift sẽ được tăng điểm

---

## 13. Logic dùng Top Clicked Products

Top Clicked Product data không dùng để lấy keyword trực tiếp.
Nó dùng để:

- đối chiếu loại sản phẩm đang hút click
- hiểu angle marketplace thực tế
- phát hiện nếu search term đang bị brand / ASIN nào thống trị mạnh
- hiểu buyer expectation từ title style của top products

App nên trích ra từ Top Clicked Product title các tín hiệu phụ như:

- audience phrases
- angle phrases
- recipient phrases
- style words lặp lại

Nhưng các phrase này chỉ được dùng như **supporting evidence**, không được override dữ liệu Search Terms chính.

---

## 14. Logic scoring tổng

Phải tách rõ **raw metric** và **application score**.

## 14.1. Raw metric

- search_volume_360d
- growth_90d
- growth_180d
- click_share_360d
- search_conversion_360d

## 14.2. Application-derived scores

### a. Relevance Score (0-1)

Điểm nội bộ dựa trên:

- product fit
- mode fit
- niche fit
- phrase clarity

### b. Trend Score (0-1)

Điểm nội bộ dựa trên:

- growth_90d
- growth_180d

### c. Intent Score (0-1)

Điểm nội bộ dựa trên việc term có mang vai trò rõ về:

- primary product query
- audience query
- gift query
- role query
- personalization query
- style / humor / occasion query

## 14.3. Keyword Score tổng

Khuyến nghị dùng công thức deterministic sau:

```text
Keyword Score =
  (Relevance Score * 0.40)
+ (Normalized Search Volume * 0.20)
+ (Normalized Click Share * 0.15)
+ (Normalized Search Conversion * 0.20)
+ (Trend Score * 0.05)
```

Lý do:

- relevance là quan trọng nhất
- volume quan trọng nhưng không được lấn át product fit
- click share giúp hiểu term có hút click không
- conversion giúp hiểu term có tín hiệu mua không
- trend có giá trị nhưng chỉ nên là tín hiệu phụ

---

## 15. Logic gán role keyword

App phải gán mỗi term vào một vai trò chính.

## 15.1. Title keyword

Điều kiện ưu tiên:

- relevance cao
- volume đủ mạnh
- conversion tốt
- phrase không quá dài
- phrase mô tả đúng sản phẩm / audience / role chính
- phù hợp với title readability

Quy tắc:

- chọn tối đa 1 primary keyword
- chọn 1 secondary support keyword
- tránh nhồi nhiều phrase trùng nghĩa

## 15.2. Bullet keyword

Điều kiện ưu tiên:

- term có ích cho việc mở rộng buyer intent
- term thể hiện audience, occasion, relationship, use-case, humor style, recipient type
- term tốt nhưng không cần giữ vị trí title

Bullet phù hợp cho:

- gift intent
- audience phrase
- occasion phrase
- job identity phrase
- relationship phrase
- style phrase

## 15.3. Description support keyword

Điều kiện ưu tiên:

- term liên quan nhưng không cần độ ngắn gọn như title
- term giúp làm rõ angle
- term giúp mô tả listing tự nhiên hơn
- term là semantic support phrase

## 15.4. Backend search term

Điều kiện ưu tiên:

- synonym
- alternate phrasing
- word order variation
- singular / plural variation
- term liên quan nhưng chưa dùng ở title hoặc bullets

Backend không nên chứa:

- branded competitor term
- IP risk term không muốn dùng
- term lệch product
- term đã xuất hiện nhiều lần vô ích ở ngoài listing

## 15.5. Reject

Term phải bị reject nếu:

- lệch product type
- lệch mode
- branded / IP risk cao nếu không muốn đi theo IP
- quá chung, không actionable
- duplicate gần như hoàn toàn của term mạnh hơn
- quá yếu cả về relevance lẫn metrics

---

## 16. Cách phân biệt JobTitle mode và Name mode

## 16.1. JobTitle mode

Mục tiêu: scale theo nghề nghiệp / vai trò / office humor / workplace identity.

Tăng điểm cho các nhóm term:

- role titles
- boss / employee / team / office / work
- profession gift phrases
- humorous office phrases nếu vẫn đúng mug context

Ví dụ output title format:

- Funny Boss Coffee Mug
- Nurse Mug Gift for Coworker
- Teacher Coffee Mug for Classroom Humor

## 16.2. Name mode

Mục tiêu: scale theo recipient role + tên riêng.

Tăng điểm cho các nhóm term:

- custom
- initial
- personalized
- mom / dad / grandma / grandpa / aunt / uncle / friend
- gift phrases cho relationship

Ví dụ output title format:

- Personalized Mom Coffee Mug
- Custom Grandma Mug Gift
- Initial Best Friend Coffee Mug

---

## 17. Logic dùng GPT-5 Mini

GPT-5 Mini phải được dùng ở ba chỗ:

### 17.1. Semantic validation

Input cho GPT-5 Mini:

- selected mode
- selected niche
- shortlisted search terms
- top clicked product titles

Task:

- xác nhận term nào thật sự gần nghĩa
- nhận diện angle chính
- nhận diện phrase nào là primary query vs supporting query

### 17.2. Listing generation

Input cho GPT-5 Mini:

- primary title keyword
- secondary keyword
- bullet keyword set
- backend candidate set
- mode
- product type = coffee mug
- tone / style preference

Task:

- tạo 3 title variants
- tạo 5 bullets
- tạo 1 description
- tạo 1 backend search term string

### 17.3. Explanation generation

Task:

- giải thích vì sao term vào title
- giải thích vì sao term chỉ ở bullet
- giải thích vì sao term bị reject

Quy tắc bắt buộc:

- GPT-5 Mini không được thêm facts không có trong dataset
- GPT-5 Mini không được nói Amazon xác nhận các scoring rule nội bộ
- GPT-5 Mini phải coi scoring rule là logic nội bộ của app

---

## 18. Quy trình đầy đủ của app

### Bước 1: Chọn nguồn dữ liệu

User chọn:

- JobTitle Google Sheet
- Name Google Sheet

### Bước 2: Chọn sheet / Customer Need

User có thể:

- phân tích một sheet cụ thể
- hoặc phân tích toàn bộ các sheet trong file rồi xếp hạng niche

### Bước 3: Parse dữ liệu

App đọc từng row Search Term và metadata đi kèm.

### Bước 4: Normalize

App chuẩn hóa numeric values và term text.

### Bước 5: Compute internal scores

- relevance score
- trend score
- intent score
- keyword score

### Bước 6: Candidate filtering

App loại term không phù hợp.

### Bước 7: Role assignment

App gán title / bullet / description / backend / reject.

### Bước 8: GPT-5 Mini pass

GPT-5 Mini nhận shortlist đã lọc để:

- validate semantic grouping
- detect angle
- generate listing text

### Bước 9: Output

App hiển thị:

- keyword tables
- recommended role per keyword
- title drafts
- bullet points
- description
- backend terms
- explanation

---

## 19. Niche ranking logic

Khi user chưa chọn cụ thể một Customer Need, app nên xếp hạng các niche trong file.

Vì sheet hiện tại là dữ liệu search-term detail của từng niche, app nên tính **Niche Opportunity Score** từ dữ liệu tổng hợp của chính sheet đó.

Khuyến nghị:

```text
Niche Opportunity Score =
  (Average Top-Term Relevance * 0.30)
+ (Average Normalized Search Volume * 0.25)
+ (Average Normalized Search Conversion * 0.20)
+ (Average Normalized Click Share * 0.15)
+ (Trend Score * 0.10)
```

Mục tiêu của score này:

- tìm niche đáng đào sâu hơn
- không chỉ nhìn volume
- cân bằng demand, intent, và conversion signal

---

## 20. Market-facing outputs cần có

App không chỉ generate listing text.
App còn phải giúp người dùng nghiên cứu thị trường.

Cần có các khối output sau:

### 20.1. Keyword map

- Primary title keywords
- Supporting title keywords
- Bullet-only keywords
- Description-only keywords
- Backend-only keywords
- Rejected keywords

### 20.2. Niche insight

- top niches in current file
- top converting terms
- top clicked terms
- fastest-growing terms
- recurring audience words
- recurring angle words

### 20.3. Competitive cues

Từ top clicked product titles, app nên thống kê:

- recurring words
- recurring gift phrases
- recurring audience phrases
- likely dominant style patterns

### 20.4. Listing output

- title drafts
- bullet drafts
- description draft
- backend string

---

## 21. Cấu trúc UI đề xuất

## 21.1. Screen 1: Data Source

- chọn JobTitle sheet URL hoặc Name sheet URL
- preview tabs
- select one niche or all niches

## 21.2. Screen 2: Analysis Setup

- product type: coffee mug
- mode: job_title / name
- choose niche(s)
- preferred tone
- preferred angle (optional)

## 21.3. Screen 3: Keyword Intelligence

- keyword table with scores
- role assignment
- reject reasons
- top clicked product evidence
- niche comparison

## 21.4. Screen 4: Listing Generator

- 3 title options
- 5 bullets
- 1 description
- backend terms
- explanation panel

## 21.5. Screen 5: Export

- CSV keyword analysis
- JSON structured output
- Markdown summary
- copy-ready listing text

---

## 22. Cấu trúc output data

## 22.1. Keyword analysis row

```json
{
  "customer_need": "boss mug",
  "search_term": "boss mug",
  "search_volume_360d": 12345,
  "growth_90d": 10.2,
  "growth_180d": 25.1,
  "click_share_360d": 3.7,
  "search_conversion_360d": 1.4,
  "relevance_score": 0.96,
  "trend_score": 0.52,
  "intent_score": 0.88,
  "keyword_score": 0.81,
  "assigned_role": "title",
  "reason": "high product fit, high mode fit, strong core query"
}
```

## 22.2. Listing output

```json
{
  "mode": "job_title",
  "customer_need": "boss mug",
  "primary_angle": "office humor",
  "secondary_angle": "work gift",
  "primary_title_keyword": "boss mug",
  "secondary_title_keyword": "coffee mug gift",
  "bullet_keywords": [
    "boss gift",
    "office gift",
    "coworker gift",
    "work humor",
    "funny coffee mug"
  ],
  "backend_terms": [
    "boss coffee cup",
    "gift for boss",
    "office coffee mug"
  ],
  "titles": [
    "Funny Boss Coffee Mug, Office Gift for Work Humor",
    "Boss Mug Gift, Funny Coffee Cup for Office Desk",
    "Office Humor Boss Mug, Coffee Gift for Coworker"
  ],
  "bullets": [
    "...",
    "...",
    "...",
    "...",
    "..."
  ],
  "description": "..."
}
```

---

## 23. Ràng buộc chất lượng

Ứng dụng phải đáp ứng các nguyên tắc sau:

- mọi metric gốc phải trace được về dữ liệu sheet
- mọi điểm số nội bộ phải có công thức rõ
- mọi quyết định gán role phải giải thích được
- GPT-5 Mini không được phép bẻ cong deterministic shortlist
- app phải cho người dùng nhìn thấy cả **raw metrics** và **derived scores**
- app phải cho người dùng export để tạo file list thủ công / bán tự động

---

## 24. Những gì không được làm

- không được nói Amazon đưa ra sẵn ngưỡng chuẩn tuyệt đối cho title / bullet / backend keyword selection
- không được bịa metric mới rồi gắn mác Amazon
- không được để model tự tiện chọn keyword ngoài context Customer Need hiện tại nếu chưa qua deterministic filtering
- không được trộn logic JobTitle và Name trong cùng một analysis run
- không được xem Top Clicked Product title là keyword source chính thay cho Search Terms

---

## 25. Prompt tóm tắt cho Antigravity

Build a web app named **Amazon POD Keyword Intelligence for Coffee Mug**.

Data source:
- The user already extracted detailed POE reports for selected Customer Needs.
- Each Google Sheet file contains multiple tabs.
- Each tab name equals one Customer Need.
- Each row is one Search Term with these columns:
  - Search Volume (Past 360 days)
  - Search Volume Growth (Past 90 days)
  - Search Volume Growth (Past 180 days)
  - Click Share (Past 360 days)
  - Search Conversion Rate (Past 360 days)
  - Top Clicked Product 1/2/3 Title + ASIN

There are two Google Sheet files:
- JobTitle mode
- Name mode

The app must:
- connect to a Google Sheet URL or accept CSV/XLSX exports
- treat each tab as one Customer Need / niche
- parse each row as one Search Term
- use deterministic scoring first
- compute relevance score, trend score, intent score, keyword score
- classify each term into: title, bullet, description, backend, reject
- use GPT-5 Mini only after deterministic filtering
- generate 3 title drafts, 5 bullets, 1 description, 1 backend search term string
- show keyword evidence, niche ranking, and explanation for every decision
- support separate analysis modes: JobTitle and Name
- focus only on Coffee Mug for current version

Important constraints:
- do not pretend Amazon provides title/bullet/backend rules directly
- treat Amazon POE metrics as raw evidence
- keep all app rules transparent and auditable
- never let the LLM override filtered keyword candidates without explanation

---

## 26. Kết luận

Đây là một ứng dụng **keyword intelligence + listing generation** dùng dữ liệu POE đã được chuẩn hóa trên Google Sheets.

Logic đúng của app phải là:

- lấy **Customer Need** làm context niche
- lấy **Search Terms** làm unit phân tích chính
- lấy **Search Volume, Click Share, Search Conversion, Growth** làm tín hiệu định lượng
- lấy **Top Clicked Products** làm bằng chứng thị trường phụ trợ
- dùng deterministic engine để chấm và phân loại keyword
- dùng GPT-5 Mini để semantic validate và generate listing

Nếu build đúng, app sẽ hỗ trợ trực tiếp cho:

- tối ưu listing hiện tại
- theo sát nhu cầu khách hàng theo keyword
- nghiên cứu mẫu đang hút click trên Amazon
- chuẩn bị tốt hơn cho quảng cáo và mở rộng scale sau này
