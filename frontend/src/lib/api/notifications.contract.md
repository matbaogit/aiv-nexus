# Hợp đồng dữ liệu — Thông báo đẩy (notifications)

> Bàn giao: **Đức** (route/OpenAPI) · **Đông** (schema + derive từ rule engine).
> FE (Tú/UX) làm UI chuông theo type trong `types.ts` — đã có **mock chạy được**
> (`mockApi.notifications` / `markNotificationRead`) làm bản tham chiếu.
> Ghi 1 entry CR (CR-023) khi implement xong + nhắn nhóm.

## 1. Thông báo là gì
Thông báo = **một rủi ro do BỘ LUẬT (rule engine R01–R07) phát hiện**, đẩy lên
chuông ở header. KHÔNG phải feed, KHÔNG do LLM sinh tự do. Mỗi thông báo **trỏ về
đúng một item** (task/blocker) ở Pulse; bấm vào → mở Pulse đúng item đó.

## 2. Shape FE nhận (nguồn chân lý: `types.ts`)
```ts
GET /api/v1/notifications  →  NotificationsResponse
{
  notifications: [
    {
      id: string,                 // ỔN ĐỊNH theo item (vd "n:blocker:<uuid>") — KHÔNG hiện UI
      level: "high" | "at_risk" | "watch",   // FE map nhãn VN; watch KHÔNG đẩy (xem §4)
      title: string,              // câu tiếng người, rule engine soạn (đã gộp hạn + ảnh hưởng)
      source: "rule_engine",
      created_at: string,         // ISO — lúc rủi ro CHẠM mức này lần đầu
      read: boolean,
      link: { item_kind: "task" | "blocker", item_id: string }
    }
  ],
  unread_count: number
}

POST /api/v1/notifications/{id}/read  →  { id: string, read: true }
```

## 3. Derive từ rule engine (Đông)
- Chạy `evaluate()` (R01–R07) trên record đã confirm → risk cards.
- Mỗi card level **high hoặc at_risk** ⇒ một notification.
- `id` = hàm ổn định của `(item_kind, item_id)` — **cùng item không đẻ nhiều bản
  trùng** khi rule chạy lại (dedupe/idempotent, đúng tinh thần CR-015).
- `title` = ghép **deterministic** từ card: `"<title> — <alert>"`
  (vd `"Chờ banner sự kiện từ team Design — Một việc đang chặn 3 công việc khác"`).
  KHÔNG để LLM tự chế; nếu cần câu mượt hơn thì AI chỉ điền field phụ, không đổi
  level/nội dung (nguyên tắc `ai_explanation` của RiskCard).
- `created_at` = thời điểm rủi ro **chạm mức này lần đầu** (lưu mốc, đừng lấy
  `now()` mỗi lần gọi — nếu không "hôm nay" sẽ luôn đúng kể cả rủi ro cũ).

## 4. Quy tắc đẩy / trạng thái
- **Chỉ đẩy `high` + `at_risk`**; `watch` không đẩy (tránh làm phiền). Sắp xếp
  nặng-trước.
- **Read state**: `POST /{id}/read` set `read=true`; giữ theo user, bền qua các
  lần refetch. `unread_count` = số `read=false`.
- Rủi ro đã tụt mức (không còn high/at_risk) ⇒ **không xuất hiện** ở lần refetch
  sau (tự biến mất), không cần xoá tay.

## 5. Giao hàng (delivery)
- **MVP = polling**: FE gọi `GET /notifications` khi mở chuông + poll nhẹ (vd
  30–60s). Đủ cho demo.
- **Realtime push (SSE/WebSocket) = roadmap** — nói "roadmap" khi pitch, đừng
  claim quá (BA-D-002/LD-D-008).

## 6. Wording (Phượng duyệt — BA-D-012)
- ⚠️ **BUG hiện tại**: `NotificationDropdown.tsx` đang hiện **"severity HIGH"**
  (chữ Anh + enum thô) — **cấm**. Phải map:
  `high → "Nguy cấp"`, `at_risk → "Có rủi ro"` (dùng `RISK_LABEL` trong
  `wording.ts`). FE sẽ sửa khi ráp data thật.
- `source`: hiển thị "Theo luật cố định" / "Bộ luật" (Phượng chốt) thay vì
  "Rule engine" nếu muốn thuần Việt.
- `id`/`item_id` (UUID) TUYỆT ĐỐI không render ra UI — chỉ dùng deep-link.

## 7. Ví dụ payload
```json
{
  "notifications": [
    {
      "id": "n:blocker:1f2e…",
      "level": "high",
      "title": "Chờ banner sự kiện từ team Design — Một việc đang chặn 3 công việc khác",
      "source": "rule_engine",
      "created_at": "2026-07-18T09:12:00Z",
      "read": false,
      "link": { "item_kind": "blocker", "item_id": "1f2e…" }
    }
  ],
  "unread_count": 1
}
```

## 8. Việc của ai
- **Đông**: schema `Notification` trong `schemas.py` + hàm derive từ
  `rules/engine.py` (dedupe theo item, mốc `created_at`, lọc high/at_risk).
- **Đức**: 2 route `GET /notifications`, `POST /notifications/{id}/read` trong
  `routers/` khớp đúng shape §2; thêm vào OpenAPI.
- **FE**: đã có type + mock + stub seam (`httpApi.notifications`), làm UI chuông;
  khi Đức lên route thật thì bỏ mock (seam đã sẵn).
