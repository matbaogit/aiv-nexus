# AIV Nexus — Mô tả dự án chi tiết

**Tên đầy đủ:** AIV Nexus — AI Operations Memory & Blocker Copilot  
**Đội thi:** Eye of the Storm  
**Track:** Đổi mới sáng tạo  
**Live:** https://aiv-nexus.vaic.matbao.ai  
**Tài khoản demo công khai:** `demo@aiv.org` / `demodemo`

## 1. Painpoint (đề bài)

Các tổ chức phi lợi nhuận thường điều phối công việc qua tin nhắn và các bản cập nhật rời rạc.

Thông tin có tồn tại, nhưng không tự biến thành một bức tranh vận hành có thể hành động.

Nỗi đau đầu tiên là cập nhật thủ công.

Điều phối viên phải đọc lại từng nguồn, nhận diện việc cần làm, rồi chép thông tin sang nơi theo dõi chung.

Trong kịch bản được phân tích, quy trình thủ công cần khoảng **21 phút** và **53 thao tác**.

Đây là số **ước lượng theo phép đếm thao tác**, với dải giả định **16–32 phút** và chọn mức sàn để tránh phóng đại lợi ích.

Các giả định công khai gồm:

- Tốc độ đọc **200 từ/phút**.
- Thời gian chép **45 giây/fact**.
- Thời gian phán đoán **30 giây/blocker**.
- Thời gian chuyển ngữ cảnh **10 giây/nguồn**.

Trong **53 thao tác** thủ công có **21 thao tác chép tay**.

Việc chép lại không chỉ tốn thời gian mà còn tạo thêm điểm có thể sai, thiếu hoặc mất liên kết với câu chữ gốc.

Nỗi đau thứ hai là blocker thường lộ muộn.

Một việc có thể đã trễ hạn.

Một blocker có thể đã chờ quá lâu.

Một chuỗi phụ thuộc có thể đang khiến nhiều việc khác cùng bị kẹt.

Nhưng nếu không có người đọc lại toàn bộ cập nhật, các tín hiệu đó chỉ được phát hiện khi họp hoặc khi hậu quả đã rõ.

Điều phối viên vì thế thường phản ứng sau sự cố thay vì can thiệp sớm.

Nỗi đau thứ ba là context và quyết định bị thất lạc.

Một quyết định quan trọng có thể nằm trong một đoạn chat cũ.

Lý do của quyết định có thể không được lưu cùng kết luận.

Người mới tham gia không biết thông tin nào là fact, thông tin nào là suy diễn và thông tin nào đã thay đổi.

Khi cần tra cứu, tổ chức phải dựa vào trí nhớ cá nhân hoặc tìm kiếm thủ công qua nhiều nguồn.

Nhân vật trung tâm của bài toán là điều phối viên.

Mỗi tuần, người này mất **ước lượng khoảng 21 phút** chỉ để dựng lại bức tranh từ các cập nhật.

Con số trên dựa trên phép đếm thao tác và các giả định đã công khai, không phải thời gian đại diện cho mọi tổ chức.

Vấn đề AIV Nexus giải quyết không phải là thiếu thêm một kênh chat.

Vấn đề là thiếu một lớp trí nhớ vận hành có bằng chứng, biết phát hiện rủi ro và biết từ chối khi không có nguồn.

## 2. Giải pháp của team

AIV Nexus biến cập nhật tự do thành trí nhớ vận hành có thể kiểm chứng.

Đây **không phải chatbot**.

Sản phẩm triển khai một luồng end-to-end thống nhất.

Người dùng bắt đầu bằng việc dán bản cập nhật theo cách họ vẫn làm hằng ngày.

Họ không phải học cách viết prompt.

Họ không phải điền một biểu mẫu phức tạp.

Họ không phải tự chia nội dung thành các trường dữ liệu.

AI đọc free-text và đề xuất các bản ghi có cấu trúc:

- Task.
- Blocker.
- Quyết định.
- Người hoặc team liên quan.
- Nguồn chứa thông tin gốc.

Mỗi đề xuất phải đi kèm **trích dẫn nguyên văn** từ nguồn.

Trích dẫn không phải phần trang trí cho câu trả lời.

Trích dẫn là điều kiện để một fact được đi tiếp trong hệ thống.

Sau bước trích xuất là cổng bằng chứng.

Nếu trích dẫn không phải chuỗi nguyên văn tồn tại trong nguồn, đề xuất bị loại.

Hệ thống không cho phép một câu nghe hợp lý trở thành fact chỉ vì mô hình tự tin.

Đề xuất qua được cổng bằng chứng sẽ **tự lưu ngay** thành trí nhớ tổ chức — người dùng không phải bấm xác nhận từng dòng (dán là xong).

Con người **hậu kiểm sau**: sửa hoặc gỡ bất kỳ bản ghi nào, bất kỳ lúc nào.

Mọi lần sửa/gỡ đều được ghi lại trong audit để truy vết.

Nguồn gốc không bị thay bằng phần diễn giải của AI.

Bản ghi đã lưu liên kết với nguồn bất biến.

AIV Nexus quản lý **5 loại bản ghi**:

- Nguồn.
- Task.
- Blocker.
- Quyết định.
- Người hoặc team.

Rule engine tất định chạy trên các bản ghi đã có bằng chứng.

Engine gồm **7 luật R01–R07**.

Các luật phát hiện những trường hợp như:

- Task trễ hạn.
- Blocker chờ lâu.
- Chuỗi phụ thuộc có nguy cơ gây nghẽn.
- Các tín hiệu rủi ro vận hành khác đã được mô tả bằng điều kiện rõ ràng.

AI không tự quyết định task nào là rủi ro chỉ dựa trên cảm nhận ngôn ngữ.

Kết quả gắn cờ đến từ luật có thể kiểm tra lại.

Khi có rủi ro, màn hình Pulse trình bày:

- Thẻ rủi ro.
- Bằng chứng liên quan.
- Việc cần làm tiếp theo.
- Context cần thiết để điều phối viên ra quyết định.

Luồng tra cứu cũng tuân theo cùng nguyên tắc.

Khi có bằng chứng phù hợp, hệ thống trả lời kèm nguồn.

Khi không có bằng chứng phù hợp, hệ thống từ chối bằng câu cố định:

> Chưa tìm thấy bằng chứng phù hợp trong dữ liệu hiện có.

Sản phẩm được tổ chức thành **3 màn hình** chính:

- **Nạp thông tin:** dán cập nhật, xem trích xuất và hậu kiểm bằng chứng.
- **Quản lý công việc (Pulse):** xem rủi ro và việc cần làm.
- **Tra cứu:** hỏi về trí nhớ tổ chức và nhận câu trả lời có nguồn.

Luồng giá trị hoàn chỉnh là:

Cập nhật tự do → trích xuất có kiểu → trích dẫn nguyên văn → cổng bằng chứng → tự lưu vào trí nhớ tổ chức → người hậu kiểm (sửa/gỡ có vết) → luật rủi ro → Pulse → tra cứu có nguồn hoặc từ chối.

Kết quả không chỉ là bản tóm tắt.

Kết quả là dữ liệu vận hành có nguồn, có audit và có ranh giới trách nhiệm rõ ràng giữa AI với con người.

## 3. Kiến trúc AI Native

AIV Nexus đặt LLM đúng vào phần việc mà LLM làm tốt.

LLM chuyển free-text thành JSON có kiểu.

LLM hỗ trợ diễn giải dữ liệu cho người dùng bằng tiếng Việt dễ hiểu.

LLM không nắm quyền quyết định cuối cùng về rủi ro.

Quyết định gắn cờ rủi ro thuộc về rule engine tất định R01–R07.

Sự phân vai này giúp hệ thống vừa tận dụng khả năng hiểu ngôn ngữ vừa giữ được tính kiểm chứng.

**Evidence gate hai lớp**

Lớp đầu tiên kiểm tra schema.

Đầu ra phải đúng kiểu dữ liệu và cấu trúc mà hệ thống chấp nhận.

Một phản hồi không đúng schema không được lưu thành fact.

Lớp tiếp theo kiểm tra trích dẫn.

Trích dẫn phải là chuỗi nguyên văn tồn tại trong nguồn.

Nếu mô hình diễn giải đúng ý nhưng không đưa được câu chữ gốc tương ứng, đề xuất vẫn bị loại.

Evidence gate vì thế kiểm tra cả hình thức lẫn căn cứ.

**Vai trò giới hạn của pgvector**

Postgres **16** với pgvector được dùng để hỗ trợ liên kết ngữ nghĩa.

Vector phục vụ việc liên kết blocker với task có liên quan.

Vector cũng hỗ trợ gộp các thực thể có khả năng trùng nhau.

Vector không được dùng để tự tạo fact.

Độ gần ngữ nghĩa chỉ là tín hiệu liên kết, không phải bằng chứng rằng một sự kiện đã xảy ra.

Mọi fact vẫn phải quay về nguồn và trích dẫn nguyên văn.

**Adapter đa provider**

Lớp AI được đặt sau một adapter đa provider.

Hệ thống hỗ trợ Gemini, FPT và OpenRouter.

Provider có thể được đổi bằng **1 biến môi trường**.

Thiết kế này giảm phụ thuộc vào một nhà cung cấp duy nhất.

Khi provider chính gặp sự cố, cơ chế fallback chuyển sang provider dự phòng theo thứ tự cấu hình — luồng xử lý tiếp tục, không sập.

Cache giúp tránh lặp lại những xử lý không cần thiết.

Fallback và cache không làm thay đổi yêu cầu về bằng chứng.

Dù phản hồi đến từ provider nào, dữ liệu vẫn phải qua cùng schema và cổng trích dẫn.

**Tra cứu hybrid và fail-closed**

Tra cứu kết hợp keyword với vector.

Keyword giữ khả năng bám vào từ khóa cụ thể trong dữ liệu.

Vector hỗ trợ tìm nội dung gần nghĩa khi cách diễn đạt khác nhau.

Phần vector có kill-switch.

Khi cần, hệ thống có thể tắt nhánh vector mà không phá vỡ nguyên tắc tra cứu có nguồn.

Bước compose vận hành theo hướng fail-closed.

Nếu không đủ bằng chứng, hệ thống không cố ghép một câu trả lời có vẻ hợp lý.

Nó trả về câu từ chối cố định.

**An toàn theo 7 lớp**

Lớp an toàn thứ nhất là trích dẫn bắt buộc phải nguyên văn.

Lớp an toàn thứ hai là từ chối khi thiếu bằng chứng.

Lớp an toàn thứ ba là nguồn bất biến.

Lớp an toàn thứ tư là audit append-only.

Audit được bảo vệ bằng trigger bất biến ở cơ sở dữ liệu.

Lớp an toàn thứ năm là AI không tự nhắn và không tự giao việc.

Lớp an toàn thứ sáu là chống prompt injection.

Nội dung nguồn được coi là dữ liệu cần phân tích, không phải chỉ thị có quyền thay đổi luật hệ thống.

Lớp an toàn thứ bảy là fail-soft.

Khi một thành phần AI không sẵn sàng, hệ thống ưu tiên giữ dữ liệu và ranh giới an toàn thay vì tạo kết quả không kiểm chứng.

**Stack triển khai**

Backend sử dụng FastAPI.

Dữ liệu được lưu trên Postgres **16** với pgvector.

Frontend sử dụng Next.js.

Các dịch vụ được đóng gói bằng Docker Compose.

Traefik đảm nhiệm lớp định tuyến triển khai.

Hệ thống được deploy bằng **1 lệnh**:

```bash
scripts/deploy.sh
```

Các cổng dịch vụ là **8100**, **8101** và **8102**.

Kiến trúc này thể hiện tính AI Native ở cách phân quyền cho AI.

AI hiểu ngôn ngữ và hỗ trợ giải thích.

Luật tất định quyết định rủi ro.

Cơ sở dữ liệu bảo vệ tính bất biến.

Con người giữ quyền hậu kiểm và hành động.

## 4. Tính khả thi áp dụng

AIV Nexus đang chạy thật trên internet tại:

https://aiv-nexus.vaic.matbao.ai

Ban giám khảo có thể đăng nhập bằng tài khoản demo công khai:

```text
demo@aiv.org
demodemo
```

Đây không chỉ là mockup giao diện.

Luồng backend, cơ sở dữ liệu, trích xuất, Pulse và tra cứu được tích hợp trong bản chạy live.

Hệ thống có **208 test pass** và **7 test skip**.

Test chạy trên Postgres thật, không thay cơ sở dữ liệu bằng mô phỏng nhẹ hơn.

Bộ test gồm **30 file test**.

Kết quả được chạy ngày **19/07**.

Seed dữ liệu được thực hiện bằng **1 lệnh**.

Lệnh seed có tính idempotent.

Chạy lại không làm dữ liệu demo nhân bản ngoài ý muốn.

Môi trường cũng có thể reset bằng **1 lệnh**.

Khả năng seed và reset giúp dựng lại demo, kiểm thử và chuẩn bị pilot nhất quán.

Dữ liệu trong demo là **synthetic**.

Dữ liệu synthetic được dùng để chứng minh luồng sản phẩm mà không giả định đã có quyền xử lý dữ liệu thật của tổ chức.

Dữ liệu thật chỉ được đưa vào pilot khi có consent.

Cách sử dụng bám sát thói quen hiện tại của điều phối viên.

Người dùng vẫn dán tin nhắn hoặc bản cập nhật tự do.

Họ không phải học AI.

Họ không phải chuyển toàn bộ công việc sang một quy trình nhập liệu mới.

Họ không phải nhớ tên trường dữ liệu hay cú pháp đặc biệt.

Giao diện sử dụng tiếng Việt thuần.

Các khái niệm kỹ thuật nội bộ không được đẩy sang người dùng cuối.

Người dùng nhìn thấy nguồn, task, blocker, quyết định, rủi ro và việc cần làm.

Chi phí vận hành phù hợp với mô hình pilot quy mô nhỏ.

Chi phí AI là **ước tính khoảng $10/tháng**.

Giả định chi phí này thuộc kịch bản vận hành **100 TNV** và mặt bằng giá tháng **07/2026**.

VPS có chi phí **ước tính 400–800k đ**.

Tổng chi phí vận hành là **ước tính khoảng $25–40/tháng** với cùng giả định **100 TNV**.

Tính khả thi đến từ việc ghép các thành phần phổ biến thành một luồng có ranh giới rõ.

Hệ thống có thể triển khai bằng Docker Compose.

Dữ liệu nằm trong Postgres.

Provider AI có thể thay đổi qua adapter.

Khi AI không đủ bằng chứng, sản phẩm giữ im lặng có kiểm soát thay vì bịa câu trả lời.

## 5. Số đo được

Các số dưới đây tách rõ số đo thật và số ước lượng.

| Chỉ số | Kết quả | Loại số liệu và điều kiện |
|---|---:|---|
| Kiểm thử tự động | **208 test pass**, **7 skip**, **30 file test** | **Đo thật** trên Postgres thật, chạy **19/07** |
| Trích xuất **1 nguồn** | Median **5.6s** | **Đo thật** từ **41 call thật** trên bản live |
| Biên thời gian trích xuất **1 nguồn** | Min **1.9s**, max **25.5s** | **Đo thật** từ cùng tập **41 call thật** |
| Dựng bức tranh từ **14 nguồn tuần tự** | **78s ≈ 1.3 phút** | **Đo thật** |
| Quy trình làm tay tương ứng | **~21 phút (1266s)**, **53 thao tác** | **Ước lượng theo op-count**, dải giả định **16–32 phút**, chọn mức sàn |
| Thao tác chép tay | **21** trong **53 thao tác** | **Ước lượng theo op-count** của quy trình thủ công |
| Mức giảm thời gian | **~16×** | So sánh **đo thật 78s** với **ước lượng 1266s** |
| Bước chép lại trong flow được đo | **0** | **Đo thật** trong luồng AIV Nexus được đo |
| Pulse | **88ms** | **Đo thật** |
| Login page | **~50ms** | **Đo thật** |
| Suất làm tay theo nguồn | **~90–101 s/nguồn** | **Ước lượng op-count** (phía thủ công) qua **4 kịch bản synthetic** khác cỡ |
| Suất làm tay theo record | **~64–68 s/record** | **Ước lượng op-count** (phía thủ công) qua **4 kịch bản synthetic** khác cỡ |

Ước lượng quy trình thủ công sử dụng các giả định công khai:

- Đọc ở tốc độ **200 từ/phút**.
- Chép **45 giây/fact**.
- Phán đoán **30 giây/blocker**.
- Chuyển ngữ cảnh **10 giây/nguồn**.

Mức **~21 phút** không được trình bày như một phép đo phổ quát cho mọi NPO.

Đó là ước lượng từ phép đếm thao tác trong kịch bản đã mô tả.

Dải giả định **16–32 phút** được công bố để thể hiện độ biến thiên của cách làm tay.

Mức **~16×** cũng không tách rời khỏi giả định này.

Nó là tỷ lệ giữa thời gian hệ thống **đo thật 78s** và thời gian thủ công **ước lượng 1266s**.

Ý nghĩa vận hành chính không chỉ nằm ở tốc độ.

Trong flow được đo, người dùng có **0 bước chép lại**.

Thông tin được trích từ nguồn, giữ trích dẫn và đi tiếp trong cùng một luồng.

Suất làm tay **~90–101 s/nguồn** và **~64–68 s/record** gần như không đổi qua **4 kịch bản synthetic** khác cỡ — nghĩa là chi phí thủ công tăng tỉ lệ thuận theo quy mô, nên mức tiết kiệm **~16×** có cơ sở giữ được khi chương trình lớn hơn.

Các kịch bản này dùng dữ liệu synthetic.

Chúng không được trình bày như bằng chứng đã xử lý dữ liệu thật của AIV hoặc của một NPO khác.

## 6. Kế hoạch pilot

Chủ pilot đề xuất là **chính AIV**, đơn vị ra đề.

Cách chọn này giúp pilot diễn ra trong bối cảnh vận hành có nhu cầu điều phối thật.

Dữ liệu demo hiện tại vẫn là synthetic.

Dữ liệu thật chỉ được đưa vào pilot khi có consent.

**T1: một chương trình thật**

AIV chọn một chương trình đang vận hành.

Điều phối viên AIV và đội Eye of the Storm thống nhất nguồn dữ liệu được phép sử dụng.

Consent được xác nhận trước khi đưa dữ liệu thật vào hệ thống.

Đội cấu hình luồng nạp, hậu kiểm, Pulse và tra cứu cho chương trình đó.

Mục tiêu của T1 là kiểm tra AIV Nexus trong nhịp làm việc thật mà không mở rộng phạm vi quá sớm.

**T2: ba team**

Pilot được mở rộng sang **3 team**.

Mỗi team tiếp tục dùng luồng dán cập nhật tự do.

Điều phối viên theo dõi chất lượng trích xuất, bằng chứng, cảnh báo và câu trả lời tra cứu.

Audit được dùng để kiểm tra những gì hệ thống đã đề xuất và những gì con người đã xác nhận.

Mục tiêu của T2 là quan sát khả năng dùng chung trí nhớ vận hành giữa các team.

**T3: đo lại và go/no-go**

Đội đo lại thời gian dựng bức tranh.

Đội đối chiếu blocker được phát hiện trước cuộc họp.

Đội kiểm tra tỷ lệ câu tra cứu có nguồn.

Điều phối viên AIV và đội Eye of the Storm cùng chịu trách nhiệm đánh giá.

Kết quả được dùng cho quyết định go/no-go.

**KPI pilot**

| KPI | Mốc pilot |
|---|---:|
| Thời gian dựng bức tranh | Từ **ước lượng ~21 phút** xuống **<5 phút** |
| Blocker được phát hiện trước họp | **≥3/tháng** |
| Câu tra cứu có nguồn | **>90%** |

Mốc ban đầu **~21 phút** là số ước lượng theo op-count.

Nó sử dụng dải giả định **16–32 phút** và các giả định thao tác đã công khai.

Trong pilot, chỉ số này sẽ được đo lại trên quy trình và dữ liệu thật có consent.

**Ước tính chi phí pilot**

Tổng chi phí là **ước tính khoảng $25–40/tháng**.

Ước tính áp dụng cho quy mô **100 TNV**.

Giả định lưu lượng là khoảng **2.200 lượt trích** và **2.500 lượt tra cứu/tháng**.

Giả định giá Gemini **3 Flash** là **$0.50/$3 per M**.

Giả định giá Embedding **2** là **$0.20/M**.

Chi phí AI tổng hợp là **ước tính khoảng $10/tháng**.

Chi phí VPS là **ước tính 400–800k đ** cho cấu hình **4vCPU/8–16GB**.

Các mức giá là **ước tính tại 07/2026**.

Chi phí thực tế trong pilot sẽ phụ thuộc lưu lượng và provider được chọn.

Consent là điều kiện bắt buộc trước khi dữ liệu thật được nhập.

Pilot không thay đổi ranh giới an toàn của sản phẩm.

AI vẫn không tự nhắn.

AI vẫn không tự giao việc.

Mọi fact vẫn cần trích dẫn nguồn.

Con người vẫn là chủ thể hậu kiểm và quyết định hành động.

## 7. Tổ chức tương tự + mở rộng (ROADMAP)

**Toàn bộ tính năng mở rộng trong mục này đều là roadmap, chưa được trình bày như tính năng đã hoàn thành.**

AIV Nexus có thể áp dụng cho các tổ chức điều phối công việc qua chat rời rạc.

Nhóm phù hợp gồm:

- NPO.
- Câu lạc bộ sinh viên.
- Ban tổ chức sự kiện.
- Đội thiện nguyện.
- Agency nhỏ.

Điểm chung của các tổ chức này là thông tin vận hành xuất hiện trước tiên trong hội thoại.

Task, blocker và quyết định bị phân tán giữa nhiều người và nhiều kênh.

Kiến trúc hiện tại cung cấp một luồng evidence gate thống nhất.

Phần mở rộng tập trung vào việc đưa thêm nguồn nạp vào đúng luồng đó.

**Roadmap: connector Zalo**

Connector Zalo OA webhook là **roadmap**.

Webhook sẽ nhận cập nhật từ kênh Zalo được tổ chức cho phép.

Nội dung nhận được chỉ đóng vai trò nguồn nạp mới.

Nó vẫn phải đi qua trích xuất, schema, kiểm tra trích dẫn nguyên văn và người hậu kiểm.

Connector không được quyền bỏ qua evidence gate.

**Roadmap: connector Slack**

Connector Slack Events API là **roadmap**.

Các sự kiện được cho phép sẽ được chuyển thành nguồn đầu vào.

Slack không trở thành một kho fact song song.

Thông tin vẫn đi vào cùng mô hình nguồn bất biến và audit hiện có.

**Roadmap: connector email**

Connector email qua IMAP hoặc forward-address là **roadmap**.

Email được tiếp nhận như nguồn, không được mặc định coi là fact đã xác nhận.

Mọi task, blocker hoặc quyết định được trích từ email vẫn phải có trích dẫn nguyên văn.

**Roadmap: connector Google Form và Google Sheet**

Connector Google Form và Google Sheet là **roadmap**.

Các connector này phục vụ những tổ chức đang thu cập nhật theo biểu mẫu hoặc bảng tính.

Chúng chỉ bổ sung cách nạp nguồn.

Chúng không thay đổi kiến trúc nguồn bất biến.

Khi các connector roadmap được triển khai, điểm nghẽn có thể được phát hiện tự động và liên tục thay vì chờ người dùng dán nội dung.

“Tự động” ở đây là tự động tiếp nhận nguồn và chạy luồng phân tích.

Nó không có nghĩa AI được tự hành động thay con người.

**Roadmap: notify chủ động**

Notify chủ động là **roadmap**.

Mục tiêu là nhắc việc sắp trễ dựa trên rủi ro do luật tất định phát hiện.

Notify không trao cho LLM quyền tự chọn người nhận hoặc tự tạo mệnh lệnh.

Cơ chế gửi phải bám vào cấu hình và quyền do con người thiết lập.

**Roadmap: phân quyền đầy đủ**

Phân quyền đầy đủ theo vai là **roadmap**.

Mục tiêu là giới hạn ai được xem nguồn, hậu kiểm bản ghi và quản lý cấu hình.

Phân quyền phải được áp dụng nhất quán với audit.

Nó không được làm mờ nguồn gốc của fact.

**Roadmap: đa ngôn ngữ**

Đa ngôn ngữ là **roadmap**.

Mục tiêu là hỗ trợ tổ chức có nguồn cập nhật bằng nhiều ngôn ngữ.

Dù ngôn ngữ thay đổi, trích dẫn vẫn phải bám đúng câu chữ trong nguồn tương ứng.

Hệ thống không được dịch một câu rồi coi bản dịch là trích dẫn nguyên văn.

**Roadmap: ranking volunteer**

Ranking volunteer là **roadmap**.

Nếu được nghiên cứu, tính năng này phải có mục đích vận hành rõ ràng, tiêu chí minh bạch và quyền kiểm soát của con người.

Ranking không được suy diễn thành đánh giá con người chỉ từ văn phong hoặc hoạt động trong chat.

Nó không được tạo fact mới từ độ tương đồng vector.

Nó không được tự động giao việc hoặc đưa ra hành động thay điều phối viên.

**Ranh giới an toàn khi mở rộng**

Kiến trúc nguồn bất biến được giữ nguyên.

Mỗi connector chỉ là một nguồn nạp mới.

Mọi đề xuất vẫn phải qua schema.

Mọi fact vẫn phải có trích dẫn nguyên văn trong nguồn.

Thiếu bằng chứng vẫn phải từ chối.

Audit vẫn append-only và được bảo vệ bằng trigger bất biến ở cơ sở dữ liệu.

AI vẫn không tự nhắn.

AI vẫn không tự giao việc.

Con người vẫn hậu kiểm được mọi bản ghi — sửa/gỡ có vết audit.

Rule engine tất định vẫn là nơi quyết định gắn cờ rủi ro.

Vector vẫn chỉ hỗ trợ liên kết blocker với task và gộp thực thể có khả năng trùng.

Vector không tạo fact.

Mở rộng kênh nạp vì thế không làm thay đổi lời hứa cốt lõi của AIV Nexus:

Mọi thông tin vận hành phải quay về nguồn.

Mọi rủi ro phải có logic kiểm tra được.

Mọi hành động vẫn thuộc quyền quyết định của con người.