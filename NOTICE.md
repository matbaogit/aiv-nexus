# NOTICE

Ghi nhận nguồn của code bên thứ ba trong AIV Nexus. **Đây là hồ sơ pháp lý, không
phải tuyên bố về thương hiệu.** AIV Design System là hệ nhận diện riêng của AIV
Nexus — xem [`docs/DESIGN-SYSTEM.md`](./docs/DESIGN-SYSTEM.md).

---

## TailAdmin — MIT License

Một phần component UI trong `src/components/` ban đầu bắt nguồn từ **TailAdmin**
(bản free, giấy phép MIT), sau đó được port sang Next.js 16 App Router và sửa
nhiều. Bảng màu, font, cách đặt tên token, và các trang sản phẩm là của AIV Nexus.

Giấy phép MIT cho phép dùng cho mục đích thương mại và sửa đổi tự do, **với một
điều kiện duy nhất**:

> "The above copyright notice and this permission notice shall be included in all
> copies or substantial portions of the Software."

Nghĩa là: giữ lại thông báo bản quyền. Việc này **không** hạn chế cách chúng ta gọi
tên hay định vị design system của mình.

### ⚠ Việc còn thiếu — cần làm trước khi phát hành ra ngoài

Thư mục nguồn `~/workspace/free-react-tailwind-admin-dashboard-main` (có chứa
`LICENSE.md`) **đã bị xoá khỏi máy** ngày 17/07/2026, nên bản `LICENSE.md` gốc
không còn để chép lại.

**Cần làm**: lấy lại nguyên văn giấy phép MIT (kèm đúng dòng copyright của tác giả)
từ repo TailAdmin upstream, rồi lưu thành `LICENSE-tailadmin.md` cạnh file này.

> Cố tình **không điền tên tác giả từ trí nhớ**: ghi sai dòng copyright còn tệ hơn
> là để trống và ghi rõ đang thiếu.

Việc này chỉ tốn vài phút và gỡ hẳn rủi ro. Nó chỉ thành vấn đề nếu repo được công
khai hoặc sản phẩm được phát hành ra ngoài — nội bộ trong cuộc thi thì chưa gấp,
nhưng đừng để quên.

---

## Thư viện khác

Các dependency trong `package.json` (Next.js, React, Tailwind CSS, ApexCharts…) giữ
giấy phép riêng của chúng, thông báo nằm sẵn trong `node_modules`. Không cái nào
đòi hỏi thêm việc gì ở mức repo này.
