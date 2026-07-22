/**
 * Kiểu dữ liệu FE — bám NGUYÊN VĂN `backend/app/schemas.py` (contract mvp-1)
 * + `backend/app/rules/engine.py` (RiskCard).
 *
 * ⚠ CR-016: mọi id là **chuỗi UUID**, KHÔNG parseInt.
 * Khi backend đổi schema → sửa ở đây cho khớp; backend thắng (CR-011).
 */

export type TaskStatus = "todo" | "in_progress" | "blocked" | "done";

export type BlockerType =
  | "external_dependency"
  | "approval"
  | "resource_access"
  | "capacity"
  | "partial";

export type RiskLevel = "watch" | "at_risk" | "high";

export type SourceType = "status_update" | "meeting_note" | "volunteer_briefing";

/* ── Extraction (POST /extract) ─────────────────────────────────────── */

export interface CompletedItem {
  title: string;
  source_quote: string;
}

export interface TaskOut {
  id: string;
  title: string;
  status: TaskStatus;
  owner: string | null;
  team: string | null;
  deadline_text: string | null;
  source_quote: string;
}

export interface BlockerOut {
  id: string;
  title: string;
  type: BlockerType;
  /** 1..n việc bị chặn, ngăn cách "; " (CR-012). Tách ra để render danh sách. */
  affected_work: string;
  dependency_owner_or_team: string | null;
  deadline_text: string | null;
  suggested_action: string | null;
  source_quote: string;
}

export interface DecisionOut {
  id: string;
  title: string;
  rationale: string | null;
  decided_by: string | null;
  source_quote: string;
}

export interface ExtractionResult {
  summary: string;
  completed_items: CompletedItem[];
  tasks: TaskOut[];
  blockers: BlockerOut[];
  decisions: DecisionOut[];
  missing_information: string[];
}

export interface ExtractRequest {
  content: string;
  type?: SourceType;
  author?: string;
  team?: string;
}

export interface ExtractResponse {
  source_id: string;
  contract_version: string;
  /** fpt | openrouter | gemini | scripted | cache — hiện badge resilience. */
  provider: string;
  request_id: string | null;
  extraction: ExtractionResult;
  /**
   * CR-015: id các record ĐÃ auto-commit (backend read-back từ DB), cùng thứ tự
   * với item trong extraction — http.ts zip vào item.id. Blocker: id THẬT sau
   * dedupe (trùng blocker cũ → id blocker gốc).
   */
  record_ids: { tasks: string[]; blockers: string[]; decisions: string[] };
  /** FE tự suy từ record_ids (mock tự bịa): có ≥1 record đã lưu. Đổi badge Inbox. */
  committed: boolean;
  /** IA 18/07 (additive): tham chiếu blocker↔task ĐÃ link (bảng thật) — Inbox hiển thị. */
  links: ExtractLink[];
  /** 18/07 tối (additive): blocker trong tin nhắn TRÙNG blocker đã có (dedupe merged)
   *  — FE hiện "Đã có trong kho", ẩn nút gỡ (gỡ nhầm blocker cũ = mất data kho). */
  reused_blockers: { id: string; title: string }[];
  /** Guard chống trùng (fix "7 bản QR"): task/decision trùng ĐÚNG title → tái dùng bản cũ. */
  reused_tasks: { id: string; title: string }[];
  reused_decisions: { id: string; title: string }[];
}

export interface ExtractLink {
  blocker_id: string;
  task_id: string;
  task_title: string;
  affected_item: string;
  /** cosine 0..1 — hiển thị % thì nhân 100. */
  similarity: number;
  /** 18/07 tối (additive, chiều task-mới↔blocker-mở): việc vừa nhắn bị chặn bởi gì/ai. */
  blocker_title?: string;
  blocker_owner?: string | null;
  /** Đếm TOÀN bảng theo blocker (không chỉ request này) — cảnh báo "đang ảnh hưởng N việc". */
  blocked_task_count?: number;
}

/* ── Hậu kiểm record (PATCH/DELETE /records/{kind}/{id}) — CR-015 ───── */

export type RecordKind = "tasks" | "blockers" | "decisions";

/** Chỉ field nghiệp vụ; field áp cho kind nào: backend/app/routers/records.py. */
export interface RecordPatch {
  title?: string;
  status?: TaskStatus;
  owner?: string | null;
  team?: string | null;
  deadline_text?: string | null;
  type?: BlockerType;
  affected_work?: string;
  dependency_owner_or_team?: string | null;
  suggested_action?: string | null;
  rationale?: string | null;
  decided_by?: string | null;
  /** CR-032 (tasks only) — form Cập nhật công việc. */
  description?: string | null;
  /** ISO datetime/date — ngày bắt đầu (tasks only, CR-032). */
  start_at?: string | null;
}

/* ── Tạo công việc thủ công (POST /tasks) — CR-032 ──────────────────── */

/** Form "Tạo mới công việc" (mockup BA đã duyệt): 4 field đầu bắt buộc.
 *  Task tạo tay: BE tự set confirmed + todo, KHÔNG source_quote (CR-031). */
export interface TaskCreateInput {
  title: string;                 // ≤120 (mockup counter)
  owner: string;                 // "Giao cho"
  start_at: string;              // ISO date "Ngày bắt đầu"
  deadline_text: string;         // "Ngày kết thúc" dd/mm/yyyy — BE resolve deadline_at
  description?: string | null;   // ≤500
  team?: string | null;
  author?: string | null;        // người bấm tạo — audit + confirmed_by
}

/* ── Pulse (GET /pulse) ─────────────────────────────────────────────── */

export interface RiskCard {
  level: RiskLevel;
  /** Mọi rule khớp, vd ["R01","R02"]. */
  rules: string[];
  item_kind: "task" | "blocker";
  item_id: string;
  title: string;
  alert: string;
  source_quote: string;
  suggested_action: string | null;
  /** AI CHỈ điền field này — không đụng level/alert. */
  ai_explanation: string | null;
  /** A3d (additive, chỉ card blocker): việc bị chặn, nối "; " (CR-012) — FE render chips. */
  affected_work?: string | null;
  /** IA 18/07 (additive, chỉ card blocker): bên giữ điều kiện — prefill người nhận follow-up. */
  dependency_owner_or_team?: string | null;
  /** CR-024 (additive): nhãn người-đọc của sự kiện tạo "Cập nhật từ … · dd/mm/yy" —
   *  BA-D-012: DÙNG CÁI NÀY trên UI, không hiện ISO thô/UUID. Null → "Không rõ nguồn". */
  source_label?: string | null;
  source_id?: string | null;
  /** Fix 18/07 (additive): card tự nói AI PHỤ TRÁCH + HẠN NÀO — thiếu là UI báo
   *  "chưa gán"/"chưa lên lịch" oan dù record đầy đủ. owner: chỉ card task. */
  owner?: string | null;
  deadline_text?: string | null;
  created_at: string;
  created_days_ago: number;
}

export interface ConfirmedItems {
  tasks: {
    id: string;
    title: string;
    status: TaskStatus;
    owner: string | null;
    deadline_text: string | null;
  }[];
  blockers: { id: string; title: string; type: BlockerType }[];
  decisions: { id: string; title: string }[];
}

export interface PulseResponse {
  risk_cards: RiskCard[];
  confirmed_items: ConfirmedItems;
  /** UI-UPGRADE A1b (additive) — KPI strip; backend cũ chưa có key này → optional. */
  counts?: {
    documents: number;
    tasks_done: number;
    tasks_total: number;
    blockers_active: number;
  };
}

/* ── Memory Search (POST /search) ───────────────────────────────────── */

export interface SourceCard {
  quote: string;
  source_id: string | null;
  type: SourceType;
  created_at: string;
  /** Popup "nguồn gốc": toàn văn update gốc + tác giả (quote chỉ là 1 đoạn). Optional. */
  author?: string | null;
  content?: string | null;
}

export interface SearchResponse {
  answer: string | null;
  sources: SourceCard[];
  no_evidence: boolean;
  provider: string | null;
  request_id: string | null;
}

/* ── Action (POST /actions) ─────────────────────────────────────────── */

export interface ActionCreate {
  title: string;
  assignee: string;
  due_date_text: string;
  /** CR-034: mô tả từ form "Tạo việc cần làm" (mockup BA) — additive. */
  description?: string | null;
  linked_blocker_id?: string | null;
  /** FEAT-05: người GIAO việc (assignee = người NHẬN) — vào audit action_created. */
  author?: string | null;
  /** 18/07 (additive): follow-up từ TASK card — BE cập nhật CHÍNH task đó trong cùng
   *  transaction (atomic, cùng bất biến hậu kiểm). Không gửi → hành vi cũ. */
  linked_task_id?: string | null;
  task_patch?: {
    title?: string;
    owner?: string | null;
    status?: string | null;
    deadline_text?: string | null;
    /** CR-032/CR-034: form đầy đủ từ Pulse cập nhật được cả mô tả + ngày bắt đầu. */
    description?: string | null;
    start_at?: string | null;
  };
}

export interface ActionOut extends ActionCreate {
  id: string;
  created_at: string;
}

/* ── Thông báo đẩy (GET /notifications) ─────────────────────────────────
   Thông báo = rủi ro do BỘ LUẬT (rule engine) phát hiện, đẩy lên chuông —
   KHÔNG phải feed mạng xã hội. Mỗi thông báo trỏ về đúng 1 item ở Pulse.
   Hợp đồng bàn giao Đức (route) + Đông (schema/derive): notifications.contract.md */
export interface NotificationItem {
  /** id ỔN ĐỊNH theo item rủi ro → 1 item không đẻ nhiều thông báo trùng
      (dedupe khi rule chạy lại). Chỉ dùng nội bộ, KHÔNG hiện ra UI. */
  id: string;
  /** Mức rủi ro. FE map ra nhãn tiếng Việt (Nguy cấp/Có rủi ro/Cần để ý) —
      TUYỆT ĐỐI không hiện "SEVERITY HIGH"/enum thô ra UI (BA-D-012). */
  level: RiskLevel;
  /** Câu tiếng người do rule engine soạn (đã gộp hạn + ảnh hưởng). */
  title: string;
  /** Nguồn phát. Hiện chỉ "rule_engine"; FE hiển thị nhãn thân thiện. */
  source: "rule_engine";
  /** ISO datetime lúc rủi ro CHẠM mức này lần đầu — FE hiện dạng tương đối. */
  created_at: string;
  /** Đã đọc chưa (bấm vào hoặc "đánh dấu đã đọc"). */
  read: boolean;
  /** Deep-link về Pulse: mở đúng item rủi ro. */
  link: { item_kind: "task" | "blocker"; item_id: string };
}

export interface NotificationsResponse {
  notifications: NotificationItem[];
  unread_count: number;
}

/* ── Kho Dữ Liệu (repository view) ──────────────────────────────────────
   Bản tổng hợp mọi thực thể đã lưu để tra cứu/dọn dẹp. HIỆN chạy trên mock
   (derive từ store) — cần API kho thật (xem CR-025). `id` chỉ dùng làm key
   React, TUYỆT ĐỐI không hiện UUID ra UI (BA-D-012). */
export interface RepoDocument {
  id: string;
  type: SourceType;
  title: string;
  author: string | null;
  team: string | null;
  created_at: string;
  content: string;
}
export interface RepoTask {
  id: string;
  title: string;
  owner: string | null;
  team: string | null;
  deadline_text: string | null;
  status: TaskStatus;
  /** 0..100 — hiện chỉ có ở mock (real API chưa có field này, CR-025). */
  progress: number;
  /** CR-031: task NGƯỜI tạo (form) không có trích dẫn → null; nút bằng chứng tự ẩn. */
  source_quote: string | null;
  /** CR-032: 2 field form Tạo/Cập nhật công việc — null với task AI trích. */
  description: string | null;
  start_at: string | null;
}
export interface RepoBlocker {
  id: string;
  title: string;
  affected_work: string;
  type: BlockerType;
  /** Bên phải chịu tháo gỡ (dependency owner/team). */
  owner: string | null;
  team: string | null;
  resolved: boolean;
  source_quote: string;
}
export interface RepoDecision {
  id: string;
  title: string;
  rationale: string | null;
  decided_by: string | null;
  created_at: string;
  source_quote: string;
}
export interface RepoDependency {
  id: string;
  /** Việc đang bị chặn. */
  blocked_task: string;
  /** Đang chờ đầu ra / bên nào. */
  waiting_on: string;
  owner: string | null;
  team: string | null;
  source_quote: string;
}
/** Nhân sự & Nhóm — cùng shape hiển thị. */
export interface RepoEntity {
  id: string;
  name: string;
  team: string | null;
  auto_created: boolean;
  mention_count: number;
}
export interface RepositorySnapshot {
  documents: RepoDocument[];
  tasks: RepoTask[];
  blockers: RepoBlocker[];
  decisions: RepoDecision[];
  dependencies: RepoDependency[];
  persons: RepoEntity[];
  teams: RepoEntity[];
}
