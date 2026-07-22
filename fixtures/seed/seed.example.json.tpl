{
  "_note": "SEED MẪU theo demo story MVP.md — Lâm THAY bằng data thật theo artefact Phượng (docs/BA/04). Idempotent theo title. Schema v2 (CR-016): state=confirmed bắt buộc kèm confirmed_at/confirmed_by (CHECK ck_*_confirm_coherent).",
  "sources": [
    {
      "type": "status_update",
      "content": "Community đã hoàn thành nội dung form đăng ký workshop. Tuy nhiên, form chưa thể mở vì đang chờ poster final từ Design. Nếu không có poster trước thứ Năm, kế hoạch truyền thông và tuyển volunteer sẽ bị lùi.",
      "author": "Trưởng nhóm Community",
      "team": "Community"
    }
  ],
  "tasks": [
    {
      "title": "Mở form đăng ký workshop",
      "status": "blocked",
      "owner": "Trưởng nhóm Community",
      "team": "Community",
      "deadline_text": "thứ Năm",
      "deadline_at": "2026-07-23T17:00:00+07:00",
      "source_quote": "form chưa thể mở vì đang chờ poster final từ Design",
      "state": "confirmed",
      "confirmed_at": "2026-07-16T21:00:00+07:00",
      "confirmed_by": "seed"
    },
    {
      "title": "Chốt volunteer roster",
      "status": "in_progress",
      "owner": null,
      "team": "Operations",
      "deadline_text": "tuần này",
      "source_quote": "Operations chưa chốt roster",
      "state": "confirmed",
      "last_update_at": "2026-07-12T09:00:00+07:00",
      "confirmed_at": "2026-07-16T21:00:00+07:00",
      "confirmed_by": "seed"
    }
  ],
  "blockers": [
    {
      "title": "Chờ poster final từ Design",
      "type": "external_dependency",
      "affected_work": "Mở form đăng ký; Kế hoạch truyền thông; Tuyển volunteer",
      "dependency_owner_or_team": "Design",
      "deadline_text": "thứ Năm",
      "deadline_at": "2026-07-23T17:00:00+07:00",
      "suggested_action": "Design Lead xác nhận ETA poster",
      "source_quote": "đang chờ poster final từ Design",
      "state": "confirmed",
      "confirmed_at": "2026-07-16T21:00:00+07:00",
      "confirmed_by": "seed"
    }
  ],
  "decisions": [
    {
      "title": "Tổ chức workshop offline",
      "rationale": "Mục tiêu networking, venue partner hỗ trợ, có hands-on session",
      "decided_by": "Trưởng ban điều hành",
      "source_quote": "quyết định tổ chức offline vì mục tiêu networking và venue partner hỗ trợ",
      "state": "confirmed",
      "confirmed_at": "2026-07-16T21:00:00+07:00",
      "confirmed_by": "seed"
    }
  ]
}