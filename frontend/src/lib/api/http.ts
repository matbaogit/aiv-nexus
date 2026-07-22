/**
 * HTTP client THẬT — cùng surface với mock (seam: index.ts).
 *
 * base mặc định "/api/v1": same-origin qua Traefik (browser đang ở
 * https://aiv-nexus.vaic.matbao.ai). Dev local ngoài docker: đặt
 * NEXT_PUBLIC_API_BASE=http://172.17.0.1:8100/api/v1.
 *
 * Lỗi luôn ném ApiError với message tiếng Việt — UI hiện trực tiếp, không
 * stacktrace (checklist Đức C "thông báo tử tế").
 */

import type {
  ActionCreate,
  ExtractResponse,
  ExtractionResult,
  NotificationsResponse,
  PulseResponse,
  RecordKind,
  RecordPatch,
  RepositorySnapshot,
  SearchResponse,
  SourceType,
  TaskCreateInput,
} from "./types";

const base = process.env.NEXT_PUBLIC_API_BASE ?? "/api/v1";
const TIMEOUT_MS = 90_000; // extract/search gọi LLM thật — Gemini lúc chậm vẫn phải đợi được

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

async function call<T>(path: string, init?: RequestInit): Promise<T> {
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(`${base}${path}`, {
      ...init,
      headers: { "content-type": "application/json" },
      signal: ctl.signal,
      cache: "no-store",
    });
    if (!res.ok) {
      let message = `Máy chủ trả lỗi (${res.status}). Thử lại giúp mình nhé.`;
      try {
        const data = await res.json();
        if (typeof data?.detail === "string") message = data.detail;
      } catch {
        /* body không phải JSON — giữ message mặc định */
      }
      throw new ApiError(message, res.status);
    }
    return (await res.json()) as T;
  } catch (e) {
    if (e instanceof ApiError) throw e;
    throw new ApiError(
      e instanceof DOMException && e.name === "AbortError"
        ? "Máy chủ phản hồi quá lâu, thử lại giúp mình nhé."
        : "Không kết nối được máy chủ. Kiểm tra mạng rồi thử lại giúp mình nhé.",
      0,
    );
  } finally {
    clearTimeout(timer);
  }
}

/** Shape thô từ backend: extraction item KHÔNG có id; id nằm trong record_ids. */
type RawExtract = Omit<ExtractResponse, "extraction" | "committed"> & {
  extraction: {
    [K in keyof ExtractionResult]: K extends "tasks" | "blockers" | "decisions"
      ? Omit<ExtractionResult[K][number], "id">[]
      : ExtractionResult[K];
  };
};

export const httpApi = {
  async extract(content: string, type?: SourceType): Promise<ExtractResponse> {
    // type optional (backend ExtractRequest đã nhận) — upload biên bản họp gửi meeting_note.
    const raw = await call<RawExtract>("/extract", {
      method: "POST",
      body: JSON.stringify(type ? { content, type } : { content }),
    });
    // Ghép id từ record_ids theo THỨ TỰ item (hợp đồng CR-015: mỗi item đã lưu
    // 1 id, cùng thứ tự extraction). Blocker là id THẬT sau dedupe — trùng điều
    // kiện chặn cũ thì id trỏ về blocker gốc, sửa/xóa vẫn đúng bản ghi DB.
    const zip = <T,>(items: Omit<T, "id">[], ids: string[]) =>
      items.map((item, i) => ({ ...item, id: ids[i] ?? "" }) as T);
    const ex: ExtractionResult = {
      ...raw.extraction,
      tasks: zip(raw.extraction.tasks, raw.record_ids.tasks),
      blockers: zip(raw.extraction.blockers, raw.record_ids.blockers),
      decisions: zip(raw.extraction.decisions, raw.record_ids.decisions),
    };
    const total =
      raw.record_ids.tasks.length +
      raw.record_ids.blockers.length +
      raw.record_ids.decisions.length;
    return { ...raw, extraction: ex, committed: total > 0 };
  },

  pulse: () => call<PulseResponse>("/pulse"),

  search: (question: string) =>
    call<SearchResponse>("/search", {
      method: "POST",
      body: JSON.stringify({ question }),
    }),

  createAction: (input: ActionCreate) =>
    call<{ id: string }>("/actions", {
      method: "POST",
      body: JSON.stringify(input),
    }),

  listActions: () =>
    call<
      {
        id: string;
        title: string;
        description: string | null; // CR-034
        assignee: string;
        due_date_text: string;
        linked_blocker_id: string | null;
      }[]
    >("/actions"),

  /** CR-032 — form "Tạo mới công việc": task NGƯỜI tạo (BE tự confirmed, không trích dẫn).
      Lỗi 422 (end<start, hạn không parse) mang message tiếng Việt — hiện thẳng được. */
  createTask: (input: TaskCreateInput) =>
    call<{ id: string; kind: "tasks"; record: Record<string, unknown> }>("/tasks", {
      method: "POST",
      body: JSON.stringify(input),
    }),

  /** Hậu kiểm CR-015 — sửa field nghiệp vụ (source_quote/state là bất biến). */
  patchRecord: (kind: RecordKind, id: string, patch: RecordPatch) =>
    call<{ id: string; updated: string[] }>(`/records/${kind}/${id}`, {
      method: "PATCH",
      body: JSON.stringify(patch),
    }),

  /** Hậu kiểm CR-015 — gỡ record sai khỏi bộ nhớ (audit record_deleted). */
  deleteRecord: (kind: RecordKind, id: string) =>
    call<{ deleted: string }>(`/records/${kind}/${id}`, { method: "DELETE" }),

  /** CR-025 — snapshot Kho Dữ Liệu (read-only; progress quy đổi từ status ở server). */
  repository: () => call<RepositorySnapshot>("/repository"),

  /** UI-UPGRADE B6 — nhật ký hệ thống cho AuditTrail (append-only, mới nhất trước). */
  audit: () =>
    call<{ id: string; event: string; detail: string; created_at: string }[]>("/audit?limit=20"),

  /** GET /notifications — rủi ro rule engine đẩy lên chuông (xem
      notifications.contract.md). Đức implement route theo đúng shape này. */
  notifications: () => call<NotificationsResponse>("/notifications"),

  /** POST /notifications/{id}/read — đánh dấu đã đọc. */
  markNotificationRead: (id: string) =>
    call<{ id: string; read: boolean }>(`/notifications/${id}/read`, {
      method: "POST",
    }),

  healthz: () => call<{ status: string; db: boolean }>("/healthz"),
};
