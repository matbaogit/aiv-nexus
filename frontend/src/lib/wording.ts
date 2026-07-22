/**
 * Nhãn hiển thị trên UI.
 *
 * ⚠ QUYỀN WORDING THUỘC BA (Phượng) — BA-D-012. File gom nhãn để Phượng soát
 * một chỗ. Cần chữ mới → hỏi Phượng.
 *
 * CẤM lộ trên UI (FEAT-08 · CR-011/015): projection, claim, idempotent,
 * DerivedAssessment, state_version, span, INSUFFICIENT_EVIDENCE, ReviewEvent,
 * và mọi mã kỹ thuật. Null → "—", không "undefined"/"NaN".
 */

import type { BlockerType, RiskLevel, TaskStatus } from "./api/types";

/* ── Risk level (Pulse) — High đỏ · At Risk vàng · Watch xám ─────────── */
export const RISK_LABEL: Record<RiskLevel, string> = {
  high: "Nguy cấp",
  at_risk: "Có rủi ro",
  watch: "Cần để ý",
};
export const RISK_TONE: Record<RiskLevel, "error" | "warning" | "light"> = {
  high: "error",
  at_risk: "warning",
  watch: "light",
};
/* Thứ tự hiện trên Pulse: nặng trước. */
export const RISK_ORDER: RiskLevel[] = ["high", "at_risk", "watch"];

/* ── Lý do (Pulse "Vì sao?") — dịch luật R01–R07 sang tiếng người ─────
   Mã R chỉ là KEY nội bộ (khớp rules/engine.py), TUYỆT ĐỐI không hiện mã ra
   UI (BA-D-012). Card hiện câu này, không hiện "R02". */
export const RULE_REASON: Record<string, string> = {
  R01: "Đang chờ một bên khác bàn giao",
  R02: "Một việc đang chặn nhiều công việc khác",
  R03: "Sắp tới hạn mà chưa xong",
  R04: "Đã lâu chưa có cập nhật mới",
  R05: "Chưa có người phụ trách hoặc chưa có hạn",
  R06: "Đã tới hạn, cần xử lý ngay",
  R07: "Đã quá hạn",
};

/* ── Badge record (CR-015: bỏ Draft/Confirmed) ──────────────────────── */
export const RECORD_BADGE = {
  committed: { label: "Đã lưu tự động", tone: "success" as const },
  needs_clarify: { label: "Cần làm rõ", tone: "warning" as const },
  no_evidence: { label: "Chưa có bằng chứng", tone: "light" as const },
};

/* ── Trạng thái task ────────────────────────────────────────────────── */
export const TASK_STATUS_LABEL: Record<TaskStatus, string> = {
  todo: "Chưa làm",
  in_progress: "Đang làm",
  blocked: "Bị chặn",
  done: "Xong",
};

/* ── Loại vướng mắc ─────────────────────────────────────────────────── */
export const BLOCKER_TYPE_LABEL: Record<BlockerType, string> = {
  external_dependency: "Chờ bên ngoài",
  approval: "Chờ phê duyệt",
  resource_access: "Thiếu quyền/tài nguyên",
  capacity: "Quá tải/ưu tiên khác",
  partial: "Xong một phần",
};

/* ── Nhãn nhóm extraction (Inbox) ───────────────────────────────────── */
export const EXTRACTION_GROUPS = {
  completed: "Đã hoàn thành",
  tasks: "Việc cần làm",
  blockers: "Vướng mắc",
  decisions: "Quyết định",
  missing: "Cần làm rõ",
};

/* ── Memory Search — câu từ chối CỐ ĐỊNH (đúng từng chữ FEAT-13) ─────── */
export const NO_EVIDENCE_MESSAGE =
  "Chưa tìm thấy bằng chứng phù hợp trong dữ liệu hiện có.";

/* ── Memory Search — 4 câu gợi ý bấm sẵn (BA sign-off 18/07, BA-D-012) ──
   ĐỀU chạy được trên seed hiện tại. KHÔNG dùng câu trỏ dữ liệu chưa seed
   (vd "cản trở mở đăng ký" / "giới hạn 150") — bấm vào bị từ chối oan
   trước mặt BGK. Đồng bộ docs/BA/04 §8. */
// Câu gợi ý khớp seed 07_vaic_story (VAIC BTC 2026) — mỗi câu ĐỀU có bằng chứng
// trong kho để trả lời + trích dẫn (map _memory_qa, Phượng/Lâm verify trên seed).
// Câu TỪ CHỐI ("vì sao hạn 18/06") CỐ Ý không đưa vào đây — để dành gõ sống ở
// demo moment 4 (D-02 rationale=null held-out).
export const SEARCH_SUGGESTIONS = [
  "Vì sao chọn FPT Tower làm địa điểm D-Day?",
  "Ai phụ trách trang Thể lệ & FAQ?",
  "Vì sao quy mô đội thi là 2–6 người?",
  "Cơ cấu đăng ký gồm mấy bước?",
];
export const SEARCH_PLACEHOLDER = "Ví dụ: Ai phụ trách trang Thể lệ & FAQ?";

/* ── Nguồn ──────────────────────────────────────────────────────────── */
/* Lead chốt 18/07 tối: nhóm nguồn GỌN, KHÔNG kèm chữ "giả định" trên UI (chuyện
   demo-data mô phỏng nói ở pitch/docs "Bối cảnh demo thực tế", không nói trên màn). */
export const SOURCE_TYPE_LABEL = {
  status_update: "Chat Zalo",
  meeting_note: "Biên bản họp",
  volunteer_briefing: "Briefing volunteer",
};

/* ── Kho Dữ Liệu — nhãn tab (Việt hoá, KHÔNG kèm tiếng Anh trong ngoặc) ─ */
export const REPO_TAB_LABEL = {
  documents: "Báo cáo gốc",
  tasks: "Đầu việc",
  blockers: "Điểm nghẽn",
  decisions: "Quyết định",
  dependencies: "Phụ thuộc",
  persons: "Nhân sự",
  teams: "Nhóm",
} as const;

/** Trạng thái tháo gỡ của điểm nghẽn trong Kho. */
export const BLOCKER_RESOLVED_LABEL = {
  active: "Đang vướng",
  resolved: "Đã tháo gỡ",
} as const;

/** Nhãn "được hệ thống tự tạo" (Person/Team suy ra từ nhắc tên). */
export const AUTO_CREATED_LABEL = "Tự động tạo";

/** Ô trống do null — BA-D-012. */
/* ── UX (a)(b) — giải thích "vì sao mức Cần để ý" cho người dùng (KHÔNG đụng
   luật R01–R07): trấn an mức thấp ≠ kém quan trọng, và biến R05 (thiếu người/
   hạn) thành hành động 1 chạm. ⚠ Giọng chữ chờ Phượng (BA) rà. */
export const WATCH_WHY = {
  R05: "Việc này chưa rõ ai làm hoặc hạn khi nào — bổ sung để theo dõi cho đúng, không phải vì kém quan trọng.",
  R04: "Mức thấp vì việc chỉ lâu chưa có cập nhật mới — không phải vì kém quan trọng.",
  default: "Mức thấp vì việc chưa tới hạn và đang trong tầm — không phải vì kém quan trọng.",
} as const;
export const WATCH_ACTION_CTA = "Thêm hạn / giao người";

/** Ô trống do null — BA-D-012. */
export const EMPTY_VALUE = "—";

/* ── UI-UPGRADE (18/07 tối, [nam] soạn — PHƯỢNG RÀ WORDING) ──────────── */

/** A3c — nhãn LOẠI rủi ro trên card (dịch từ rule ưu tiên nhất; mã R không lộ).
    Thứ tự ưu tiên khi card trúng nhiều rule: R07 > R02 > R06 > R01 > R03 > R04 > R05. */
export const RISK_TYPE_PRIORITY = ["R07", "R02", "R06", "R01", "R03", "R04", "R05"];
export const RISK_TYPE_LABEL: Record<string, string> = {
  R07: "Quá hạn",
  R02: "Phụ thuộc nghiêm trọng",
  R06: "Điểm nghẽn gấp",
  R01: "Chờ bàn giao",
  R03: "Sát hạn",
  R04: "Chậm cập nhật",
  R05: "Thiếu thông tin",
};

/** A3a — nhãn khối AI giải thích trên card. */
export const AI_EXPLAIN_LABEL = "AIV Nexus nhận định";
/** A3b — nhãn 2 khối tách trên card đầy đủ. */
export const IMPACT_LABEL = "Tác động";
export const NEXT_ACTION_LABEL = "Hành động khuyên nghị";

/** B5 — CTA Inbox nói rõ cơ chế tự lưu (brief: auto-commit + hậu kiểm). */
export const INBOX_CTA = "Phân tích";
export const INBOX_CTA_HINT =
  "AI trích xuất → lưu ngay vào bộ nhớ tổ chức → bạn sửa hoặc gỡ được từng mục.";

/** B4 — 2 mẫu dán DÀI cho demo (mockup AIExtractor 34-60). ⚠ Thực thể phải khớp
    seed 04 — Phượng đối chiếu tên người/team trước khi quay video. */
export const INBOX_TEMPLATES: { label: string; text: string }[] = [
  {
    label: "Mẫu: update tuần",
    text:
      "Update tuần của team Cộng đồng: chuỗi countdown đăng ký sớm đã lên lịch xong, " +
      "loạt bài giới thiệu 8 track đã đăng được 5 bài. Vướng ở chỗ chưa dựng được space " +
      "#team-intros trên Circle vì chưa có quyền admin nền tảng, đang chờ bên quản trị Circle cấp trong tuần. " +
      "Nhóm thống nhất tạm dùng LUMA làm điểm đăng ký chính cho tới khi Circle thông, tránh nghẽn luồng đăng ký. " +
      "Nếu quyền admin trễ quá thứ Sáu thì việc trực hàng chờ câu hỏi thí sinh trên Circle cũng phải lùi.",
  },
  {
    label: "Mẫu: biên bản họp",
    text:
      "Biên bản họp Vận hành sáng nay: nhóm chốt phương án check-in D-Day bằng QR kết hợp đối chiếu " +
      "mã referral của Ambassador, do lượng thí sinh đông và cần đo hiệu quả kênh Ambassador. " +
      "Việc dựng flow check-in giao cho My, hạn thứ Sáu. " +
      "Phần khảo sát vị trí food truck và điện nước sân trước đang chậm vì Sơn (Ops Lead) bị kéo sang việc khác, chưa có người thay. " +
      "Nhóm cũng quyết ký hợp đồng food truck phục vụ 48 giờ để kịp công bố cùng chương trình Launch Your Journey.",
  },
];
