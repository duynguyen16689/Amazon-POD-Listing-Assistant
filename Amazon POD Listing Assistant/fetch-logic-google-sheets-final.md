# Logic fetch sheet trong Data Sources

## Rule tổng quát

Desktop app phải giữ đúng parity với app web ở Step 1 Data Sources.

Nguồn chính là Google Sheets, và app không được tự ý fetch tất cả mọi sheet nếu web app không làm như vậy.

## Cách hiểu sheet nào cần fetch

Có hai Google Sheet file chính theo mode:
- JobTitle data
- Name data

Mỗi Google Sheet file chứa nhiều tab.

Mỗi tab tương ứng với một Customer Need / niche.

Vì vậy, logic đúng không phải là fetch toàn bộ mọi tab của mọi sheet source một cách mặc định.

## Sheet nào cần fetch

Chỉ fetch các sheet source và tab mà user đã chọn để phân tích.

Cụ thể:
1. User chọn mode (`job_title` hoặc `name`).
2. App ưu tiên sheet source tương ứng với mode đó.
3. User load danh sách tabs của sheet đó.
4. User chọn một niche hoặc nhiều niche cần phân tích.
5. Chỉ các tab đã được chọn mới được fetch rows.

## Sheet nào không cần fetch

Không fetch các sheet source không thuộc mode hiện tại.

Không fetch các tab user chưa chọn.

Không fetch toàn bộ tất cả tabs chỉ vì app load được danh sách tab.

Không merge dữ liệu từ các tab không được chọn vào pipeline phân tích.

## Trường hợp có thêm Google Sheet source

Nếu app web cho phép thêm Google Sheet link, thì desktop cũng có thể có nhiều sheet source.

Tuy nhiên, việc có nhiều source không có nghĩa là phải fetch tất cả.

Chỉ fetch source nào user đã bật/chọn dùng cho batch phân tích hiện tại.

## Rule merge

App nên cho 2 lựa chọn rõ ràng:
- Use only selected primary tabs
- Merge all selected tabs

Nếu user không bật merge, thì chỉ dùng tab đang chọn chính.

Nếu user bật merge, thì chỉ merge những tab đã selected, không merge toàn bộ tab trong sheet.

## Logic đúng của nút Tabs và Fetch

Nút `Tabs` chỉ có nhiệm vụ load metadata danh sách tab để user chọn.

Nút `Fetch` mới là bước lấy rows từ các tab đã selected.

Vì vậy:
- Load được tabs không đồng nghĩa là phải fetch toàn bộ data.
- Có tab xuất hiện trong UI không đồng nghĩa tab đó sẽ đi vào analysis.

## Pipeline đúng

1. Chọn mode.
2. Chọn sheet source phù hợp mode.
3. Load tabs.
4. Chọn tab cần dùng.
5. Fetch chỉ tab đã chọn.
6. Preview dữ liệu fetched.
7. Chạy analysis trên dữ liệu đã fetch.

## Kết luận

Rule chốt là: app chỉ fetch dữ liệu từ các tab/source được user chọn cho lần phân tích hiện tại; các sheet hoặc tab còn lại chỉ là metadata hoặc source dự phòng, không tự động đi vào analysis.
