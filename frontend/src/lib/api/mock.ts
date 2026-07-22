/**
 * ⚠⚠ MOCK — PHẢI GỠ / TRỎ BACKEND THẬT TRƯỚC KHI DEMO ⚠⚠
 *
 * Khớp NGUYÊN VĂN contract `backend/app/schemas.py` + rule engine
 * `backend/app/rules/engine.py` (R01–R07, CR-013). Khi `docker compose up` cho
 * backend chạy ở :8100 → đổi seam `src/lib/api/index.ts` trỏ HTTP client thật
 * rồi xoá file này. Không component nào import mock trực tiếp.
 *
 * Ngữ nghĩa theo CR-015: extraction hợp lệ (đủ source_quote) → AUTO-COMMIT
 * thẳng, không có bước Confirm. Human oversight = hậu kiểm (sửa/xoá).
 *
 * So hạn theo NGÀY, "hôm nay" = lúc gọi (CR-013). Seed lưu offset ngày, quy ra
 * ngày thật lúc evaluate → deterministic theo ngày chạy, không hardcode.
 */

import type {
  ActionCreate,
  ActionOut,
  BlockerOut,
  DecisionOut,
  ExtractResponse,
  ExtractionResult,
  NotificationsResponse,
  PulseResponse,
  RepositorySnapshot,
  RepoDependency,
  RepoEntity,
  RiskCard,
  SearchResponse,
  SourceCard,
  SourceType,
  TaskCreateInput,
  TaskOut,
} from "./types";

/* ── Store: entity đã confirm (auto-commit) ─────────────────────────── */

interface SeedTask extends TaskOut {
  /** ngày lệch so với hôm nay (âm = đã qua). null = không hạn. */
  deadline_offset: number | null;
  /** cập nhật gần nhất cách đây bao nhiêu ngày (R04). */
  last_update_days: number;
  created_days_ago: number;
  source_id: string | null;
  /** CR-032 (form công việc) — chỉ task tạo tay có; seed AI để trống. */
  description?: string | null;
  start_at?: string | null;
}
interface SeedBlocker extends BlockerOut {
  deadline_offset: number | null;
  created_days_ago: number;
  source_id: string | null;
}
interface SeedDecision extends DecisionOut {
  source_id: string;
}
interface Source {
  id: string;
  type: SourceType;
  content: string;
  author: string | null;
  team: string | null;
  created_at: string;
}

interface Store {
  sources: Source[];
  tasks: SeedTask[];
  blockers: SeedBlocker[];
  decisions: SeedDecision[];
  actions: ActionOut[];
  audit: string[];
  seq: number;
}

let store: Store;

/* Overlay cho Kho Dữ Liệu (mock): tiến độ task người dùng kéo + blocker đã
   đánh dấu xong. Tách khỏi store để không đụng shape seed; reset cùng store. */
let repoProgress: Record<string, number> = {};
let repoResolved: Record<string, boolean> = {};
/* id thông báo đã đọc (mock) — giữ qua các lần refetch, xoá khi reset. */
const readNotifs = new Set<string>();

const id = (p: string) => `${p}-${store.seq++}`;

/* ── Seed: demo story MVP.md + kịch bản CR-012 (Design chặn 3 task) ──── */

function seed(): Store {
  const s: Store = {
    sources: [],
    tasks: [],
    blockers: [],
    decisions: [],
    actions: [],
    audit: [],
    seq: 1,
  };
  const src = (
    type: SourceType,
    content: string,
    author: string,
    team: string,
    daysAgo: number,
  ) => {
    const t = new Date();
    t.setDate(t.getDate() - daysAgo);
    const o: Source = {
      id: `src-${s.seq++}`,
      type,
      content,
      author,
      team,
      created_at: t.toISOString(),
    };
    s.sources.push(o);
    return o.id;
  };

  const sBanner = src(
    "status_update",
    "Team Design báo banner sự kiện bị chậm, chưa giao được. Ảnh hưởng ba việc của tụi mình.",
    "Linh",
    "Operations",
    2,
  );
  const sOffline = src(
    "meeting_note",
    "Chốt tổ chức offline: ưu tiên networking trực tiếp, venue partner hỗ trợ chỗ, có hands-on session.",
    "Hà",
    "Program",
    6,
  );
  const sCap = src(
    "meeting_note",
    "Giới hạn 150 người đăng ký: sức chứa hội trường và tỉ lệ mentor/participant.",
    "Hà",
    "Program",
    6,
  );

  // CR-012: 1 blocker Design chặn 3 việc (R02 → High; hạn hôm qua → R06 → High)
  s.blockers.push({
    id: `blk-${s.seq++}`,
    title: "Chờ banner sự kiện từ team Design",
    type: "external_dependency",
    affected_work:
      "Đăng bài truyền thông; Chuẩn bị standee in ấn; Gửi email mời mentor",
    dependency_owner_or_team: "team Design",
    deadline_text: "hôm qua",
    deadline_offset: -1,
    suggested_action: "Design Lead xác nhận ETA banner",
    source_quote: "banner sự kiện bị chậm, chưa giao được",
    source_id: sBanner,
    created_days_ago: 2,
  });

  // Task quá hạn hẳn (R07 → High)
  s.tasks.push({
    id: `tsk-${s.seq++}`,
    title: "Chốt danh sách volunteer ca sáng",
    status: "in_progress",
    owner: "Tuấn",
    team: "Operations",
    deadline_text: "hôm qua",
    deadline_offset: -2,
    last_update_days: 1,
    created_days_ago: 4,
    source_quote: "",
    source_id: null,
  });
  // Task sắp tới hạn (R03 → At Risk)
  s.tasks.push({
    id: `tsk-${s.seq++}`,
    title: "In standee cho khu check-in",
    status: "todo",
    owner: "Linh",
    team: "Operations",
    deadline_text: "mai",
    deadline_offset: 1,
    last_update_days: 1,
    created_days_ago: 3,
    source_quote: "",
    source_id: null,
  });
  // Task stale > 3 ngày (R04 → Watch)
  s.tasks.push({
    id: `tsk-${s.seq++}`,
    title: "Soạn kịch bản dẫn chương trình",
    status: "in_progress",
    owner: "Ngọc",
    team: "Program",
    deadline_text: null,
    deadline_offset: null,
    last_update_days: 5,
    created_days_ago: 6,
    source_quote: "",
    source_id: null,
  });
  // Task thiếu owner (R05 → Watch)
  s.tasks.push({
    id: `tsk-${s.seq++}`,
    title: "Đặt nước uống cho sự kiện",
    status: "todo",
    owner: null,
    team: "Operations",
    deadline_text: null,
    deadline_offset: null,
    last_update_days: 1,
    created_days_ago: 2,
    source_quote: "",
    source_id: null,
  });

  s.decisions.push({
    id: `dec-${s.seq++}`,
    title: "Tổ chức workshop offline",
    rationale:
      "ưu tiên networking trực tiếp, venue partner hỗ trợ chỗ, có hands-on session",
    decided_by: "Hà",
    source_quote:
      "Chốt tổ chức offline: ưu tiên networking trực tiếp, venue partner hỗ trợ chỗ, có hands-on session.",
    source_id: sOffline,
  });
  s.decisions.push({
    id: `dec-${s.seq++}`,
    title: "Giới hạn 150 người đăng ký",
    rationale: "sức chứa hội trường và tỉ lệ mentor/participant",
    decided_by: "Hà",
    source_quote:
      "Giới hạn 150 người đăng ký: sức chứa hội trường và tỉ lệ mentor/participant.",
    source_id: sCap,
  });

  return s;
}

store = seed();

/* ── Rule engine R01–R07 — port từ backend/app/rules/engine.py ───────── */

const LEVEL_ORDER: Record<string, number> = { high: 3, at_risk: 2, watch: 1 };

function evaluate(): RiskCard[] {
  const cards = new Map<string, RiskCard>();
  const createdOffset = new Map<string, number>();

  const getPastDateString = (daysAgo: number) => {
    const d = new Date("2026-07-18");
    d.setDate(d.getDate() - daysAgo);
    return `${d.getDate()}/${d.getMonth() + 1}/${d.getFullYear()}`;
  };

  const merge = (
    key: string,
    level: RiskCard["level"],
    rule: string,
    base: Omit<RiskCard, "level" | "rules">,
  ) => {
    const c = cards.get(key);
    if (c) {
      c.rules.push(rule);
      if (LEVEL_ORDER[level] > LEVEL_ORDER[c.level]) {
        c.level = level;
        c.alert = base.alert;
      }
    } else {
      cards.set(key, { ...base, level, rules: [rule] });
    }
  };

  for (const b of store.blockers) {
    createdOffset.set(`blocker:${b.id}`, -b.created_days_ago);
    const nAffected = b.affected_work.split(";").filter((w) => w.trim()).length;
    const common = {
      item_kind: "blocker" as const,
      item_id: b.id,
      title: b.title,
      source_quote: b.source_quote,
      suggested_action: b.suggested_action,
      ai_explanation: null,
      created_at: getPastDateString(b.created_days_ago),
      created_days_ago: b.created_days_ago,
    };
    merge(`b:${b.id}`, "at_risk", "R01", {
      ...common,
      alert: `Công việc đang chờ ${b.dependency_owner_or_team ?? "bên phụ trách"}`,
    });
    if (nAffected >= 2)
      merge(`b:${b.id}`, "high", "R02", {
        ...common,
        alert: `Một việc đang chặn ${nAffected} công việc khác`,
      });
    if (b.deadline_offset !== null && b.deadline_offset <= 0)
      merge(`b:${b.id}`, "high", "R06", { ...common, alert: "Cần xử lý ngay" });
  }

  for (const t of store.tasks) {
    createdOffset.set(`task:${t.id}`, -t.created_days_ago);
    const undone = t.status !== "done";
    const d = t.deadline_offset;
    const common = {
      item_kind: "task" as const,
      item_id: t.id,
      title: t.title,
      source_quote: t.source_quote,
      suggested_action: null,
      ai_explanation: null,
      created_at: getPastDateString(t.created_days_ago),
      created_days_ago: t.created_days_ago,
    };
    if (undone && d !== null && d >= 0 && d <= 1)
      merge(`t:${t.id}`, "at_risk", "R03", {
        ...common,
        alert: "Sắp tới hạn nhưng chưa xong",
      });
    if (undone && d !== null && d < 0)
      merge(`t:${t.id}`, "high", "R07", {
        ...common,
        alert: "Đã quá hạn, chưa có báo cáo hoàn thành",
      });
    if (undone && t.last_update_days > 3)
      merge(`t:${t.id}`, "watch", "R04", {
        ...common,
        alert: "Chưa có cập nhật gần đây",
      });
    if (!t.owner || (!t.deadline_offset && !t.deadline_text))
      merge(`t:${t.id}`, "watch", "R05", {
        ...common,
        alert: "Chưa rõ ai làm hoặc hạn khi nào",
      });
  }

  return [...cards.values()].sort((a, b) => {
    const lv = LEVEL_ORDER[b.level] - LEVEL_ORDER[a.level];
    if (lv) return lv;
    const nr = b.rules.length - a.rules.length;
    if (nr) return nr;
    const ca =
      (createdOffset.get(`${a.item_kind}:${a.item_id}`) ?? -999) -
      (createdOffset.get(`${b.item_kind}:${b.item_id}`) ?? -999);
    if (ca) return ca;
    return a.item_id.localeCompare(b.item_id);
  });
}

/* ── Extraction: nhận diện kịch bản để mô phỏng AI deterministic ─────── */

function extractPoster(): ExtractionResult {
  return {
    summary:
      "Community đã xong nội dung form đăng ký nhưng đang chờ poster từ Design.",
    completed_items: [
      {
        title: "Hoàn thành nội dung form đăng ký workshop",
        source_quote: "đã hoàn thành nội dung form đăng ký workshop",
      },
    ],
    tasks: [
      {
        id: id("tsk"),
        title: "Mở form đăng ký workshop",
        status: "blocked",
        owner: null,
        team: "Community",
        deadline_text: "thứ Năm",
        source_quote: "form chưa thể mở vì đang chờ poster final từ Design",
      },
    ],
    blockers: [
      {
        id: id("blk"),
        title: "Chờ poster final từ Design",
        type: "external_dependency",
        affected_work:
          "Mở form đăng ký; Kế hoạch truyền thông; Tuyển volunteer",
        dependency_owner_or_team: "Design",
        deadline_text: "thứ Năm",
        suggested_action: "Design Lead xác nhận ETA poster",
        source_quote: "đang chờ poster final từ Design",
      },
    ],
    decisions: [],
    missing_information: ["Design chưa cho biết ETA poster cụ thể"],
  };
}

function extractGeneric(content: string): ExtractionResult {
  return {
    summary: "Đã ghi nhận cập nhật.",
    completed_items: [],
    tasks: [
      {
        id: id("tsk"),
        title: content.slice(0, 60) + (content.length > 60 ? "…" : ""),
        status: "todo",
        owner: null,
        team: null,
        deadline_text: null,
        source_quote: content.slice(0, 80),
      },
    ],
    blockers: [],
    decisions: [],
    missing_information: content.trim() ? [] : ["Nội dung trống"],
  };
}

const delay = (ms = 350) => new Promise((r) => setTimeout(r, ms));

/* ── API — mỗi hàm map 1 endpoint backend ───────────────────────────── */

export const mockApi = {
  /** POST /extract — CR-015: hợp lệ → auto-commit thẳng vào store. */
  async extract(
    content: string,
    type: SourceType = "status_update",
  ): Promise<ExtractResponse> {
    await delay(500);
    const sourceId = id("src");
    store.sources.push({
      id: sourceId,
      type,
      content,
      author: "Bạn",
      team: null,
      created_at: new Date().toISOString(),
    });

    const lc = content.toLowerCase();
    const isPoster =
      lc.includes("poster") || lc.includes("đăng ký") || lc.includes("design");
    const extraction = isPoster ? extractPoster() : extractGeneric(content);

    /* Hợp lệ = task/blocker/decision đều có source_quote thật trong nguồn. */
    const allQuoted = [
      ...extraction.tasks,
      ...extraction.blockers,
      ...extraction.decisions,
    ].every((r) => r.source_quote && content.includes(r.source_quote));
    const committed = allQuoted;

    if (committed) {
      /* Dedup nhẹ theo title (mô phỏng vector-link CR-015): dán cùng một
         update 2 lần không đẻ thêm bản ghi trùng — chỉ LINK vào cái đã có. */
      const hasTitle = (arr: { title: string }[], t: string) =>
        arr.some((x) => x.title.trim() === t.trim());
      for (const t of extraction.tasks) {
        if (hasTitle(store.tasks, t.title)) continue;
        store.tasks.push({
          ...t,
          deadline_offset: t.deadline_text === "thứ Năm" ? 2 : null,
          last_update_days: 0,
          created_days_ago: 0,
          source_id: sourceId,
        });
      }
      for (const b of extraction.blockers) {
        if (hasTitle(store.blockers, b.title)) continue;
        store.blockers.push({
          ...b,
          deadline_offset: b.deadline_text === "thứ Năm" ? 2 : null,
          created_days_ago: 0,
          source_id: sourceId,
        });
      }
      store.audit.push(`extract auto-committed source ${sourceId}`);
    } else {
      store.audit.push(`extract ${sourceId} — cần làm rõ (thiếu quote)`);
    }

    return {
      source_id: sourceId,
      contract_version: "mvp-1",
      provider: "scripted",
      request_id: `mock-${store.seq}`,
      extraction,
      record_ids: committed
        ? {
            tasks: extraction.tasks.map((t) => t.id),
            blockers: extraction.blockers.map((b) => b.id),
            decisions: extraction.decisions.map((d) => d.id),
          }
        : { tasks: [], blockers: [], decisions: [] },
      committed,
      links: [], // mock không có bảng link thật — Inbox ẩn khối tham chiếu
      reused_blockers: [], // mock không dedupe thật
      reused_tasks: [],
      reused_decisions: [],
    };
  },

  /** GET /pulse — risk_cards (R01–R07) + confirmed_items. */
  async pulse(): Promise<PulseResponse> {
    await delay(250);
    return {
      risk_cards: evaluate(),
      confirmed_items: {
        tasks: store.tasks.map((t) => ({
          id: t.id,
          title: t.title,
          status: t.status,
          owner: t.owner,
          deadline_text: t.deadline_text,
        })),
        blockers: store.blockers.map((b) => ({
          id: b.id,
          title: b.title,
          type: b.type,
        })),
        decisions: store.decisions.map((d) => ({ id: d.id, title: d.title })),
      },
    };
  },

  /** POST /search — keyword match trên record đã confirm; rỗng → no_evidence. */
  async search(question: string): Promise<SearchResponse> {
    await delay(450);
    const q = question.toLowerCase();
    const card = (sid: string | null, quote: string): SourceCard => {
      const s = store.sources.find((x) => x.id === sid);
      return {
        quote,
        source_id: sid,
        type: s?.type ?? "status_update",
        created_at: s?.created_at ?? new Date().toISOString(),
        author: s?.author ?? null,       // popup nguồn gốc: tác giả update
        content: s?.content ?? null,     // popup nguồn gốc: toàn văn update
      };
    };
    const ok = (answer: string, sources: SourceCard[]): SearchResponse => ({
      answer,
      sources,
      no_evidence: false,
      provider: "scripted",
      request_id: `mock-${store.seq}`,
    });

    if (q.includes("offline") || q.includes("trực tiếp")) {
      const d = store.decisions.find((x) => x.title.includes("offline"));
      if (d) return ok(`Team chọn tổ chức offline vì ${d.rationale}.`, [card(d.source_id, d.source_quote)]);
    }
    if (
      q.includes("blocking") ||
      q.includes("registration") ||
      q.includes("đăng ký") ||
      q.includes("form")
    ) {
      const b = store.blockers.find(
        (x) => x.title.toLowerCase().includes("poster") || x.affected_work.includes("đăng ký"),
      );
      if (b)
        return ok(
          `Việc mở form đăng ký đang bị chặn: ${b.title} (phụ trách: ${b.dependency_owner_or_team}).`,
          [card(b.source_id, b.source_quote)],
        );
    }
    if (q.includes("150") || q.includes("cap") || q.includes("giới hạn")) {
      const d = store.decisions.find((x) => x.title.includes("150"));
      if (d) return ok(`Giới hạn 150 người vì ${d.rationale}.`, [card(d.source_id, d.source_quote)]);
    }

    // Không bằng chứng → câu từ chối CỐ ĐỊNH, KHÔNG bịa
    return {
      answer: null,
      sources: [],
      no_evidence: true,
      provider: null,
      request_id: null,
    };
  },

  /** POST /actions — tạo follow-up. */
  async createAction(input: ActionCreate): Promise<ActionOut> {
    await delay(200);
    const a: ActionOut = {
      ...input,
      id: id("act"),
      created_at: new Date().toISOString(),
    };
    store.actions.push(a);
    store.audit.push(`action created ${a.id}`);
    return a;
  },

  /** POST /tasks (mock) — CR-032 form Tạo công việc: confirmed ngay, không trích dẫn. */
  async createTask(input: TaskCreateInput) {
    await delay(200);
    const t: SeedTask = {
      id: id("tsk"),
      title: input.title,
      status: "todo",
      owner: input.owner,
      team: input.team ?? null,
      deadline_text: input.deadline_text,
      deadline_offset: null,
      last_update_days: 0,
      created_days_ago: 0,
      source_quote: "", // task tạo tay không trích dẫn (TaskOut đòi string → rỗng ~ null)
      source_id: null,
      description: input.description ?? null,
      start_at: input.start_at,
    };
    store.tasks.push(t);
    store.audit.push(`task created manual ${t.id}`);
    return { id: t.id, kind: "tasks" as const, record: {} };
  },

  /** Hậu kiểm (CR-015): xoá record đã lưu → Pulse/Search cập nhật theo. */
  /** PATCH /records (mock) — hậu kiểm sửa field nghiệp vụ (CR-015; repository CR-025 dùng).
      Kind SỐ NHIỀU khớp surface http.ts (RecordKind). */
  async patchRecord(
    kind: "tasks" | "blockers" | "decisions",
    recordId: string,
    patch: Record<string, unknown>,
  ) {
    await delay(200);
    const rows: { id: string }[] =
      kind === "tasks" ? store.tasks : kind === "blockers" ? store.blockers : store.decisions;
    rows.filter((r) => r.id === recordId).forEach((r) => Object.assign(r, patch));
    store.audit.push(`record updated ${kind} ${recordId}`);
    return { id: recordId, updated: Object.keys(patch) };
  },

  /** Kind SỐ NHIỀU — khớp surface http.ts (RecordKind); fix landmine seam-flip CR-025. */
  async deleteRecord(kind: "tasks" | "blockers" | "decisions", recordId: string) {
    await delay(200);
    if (kind === "tasks")
      store.tasks = store.tasks.filter((t) => t.id !== recordId);
    if (kind === "blockers")
      store.blockers = store.blockers.filter((b) => b.id !== recordId);
    if (kind === "decisions")
      store.decisions = store.decisions.filter((d) => d.id !== recordId);
    store.audit.push(`record deleted ${kind} ${recordId}`);
  },

  /** GET /repository (mock) — tổng hợp mọi thực thể đã lưu để tra cứu/dọn dẹp.
      Real API CHƯA có endpoint này (CR-025) — derive từ store cho demo. */
  async repository(): Promise<RepositorySnapshot> {
    await delay(300);
    const srcAt = (sid: string | null) =>
      store.sources.find((x) => x.id === sid)?.created_at ??
      new Date().toISOString();
    const statusProgress: Record<string, number> = {
      done: 100,
      in_progress: 50,
      blocked: 25,
      todo: 0,
    };

    const documents = store.sources.map((s) => ({
      id: s.id,
      type: s.type,
      title:
        s.content.split(/[.\n]/)[0].trim().slice(0, 80) ||
        "Cập nhật không tiêu đề",
      author: s.author,
      team: s.team,
      created_at: s.created_at,
      content: s.content,
    }));

    const tasks = store.tasks.map((t) => ({
      id: t.id,
      title: t.title,
      owner: t.owner,
      team: t.team,
      deadline_text: t.deadline_text,
      status: t.status,
      progress: repoProgress[t.id] ?? statusProgress[t.status] ?? 0,
      source_quote: t.source_quote,
      // CR-032: field form công việc (null với task AI seed)
      description: t.description ?? null,
      start_at: t.start_at ?? null,
    }));

    const blockers = store.blockers.map((b) => ({
      id: b.id,
      title: b.title,
      affected_work: b.affected_work,
      type: b.type,
      owner: b.dependency_owner_or_team,
      team: null,
      resolved: repoResolved[b.id] ?? false,
      source_quote: b.source_quote,
    }));

    const decisions = store.decisions.map((d) => ({
      id: d.id,
      title: d.title,
      rationale: d.rationale,
      decided_by: d.decided_by,
      created_at: srcAt(d.source_id),
      source_quote: d.source_quote,
    }));

    // Mối phụ thuộc: mỗi việc bị chặn trong affected_work (ngăn "; ") → 1 dòng.
    const dependencies: RepoDependency[] = [];
    for (const b of store.blockers) {
      b.affected_work
        .split(";")
        .map((w) => w.trim())
        .filter(Boolean)
        .forEach((w, i) => {
          dependencies.push({
            id: `${b.id}-dep-${i}`,
            blocked_task: w,
            waiting_on: b.dependency_owner_or_team ?? b.title,
            owner: b.dependency_owner_or_team,
            team: null,
            source_quote: b.source_quote,
          });
        });
    }

    // Nhân sự (owner task+blocker) & Nhóm (team task) — gộp, đếm lần nhắc.
    const persons = new Map<string, RepoEntity>();
    const bump = (name: string | null, team: string | null) => {
      if (!name) return;
      const e = persons.get(name);
      if (e) {
        e.mention_count++;
        if (!e.team && team) e.team = team;
      } else {
        persons.set(name, {
          id: `person-${name}`,
          name,
          team,
          auto_created: false,
          mention_count: 1,
        });
      }
    };
    for (const t of store.tasks) bump(t.owner, t.team);
    for (const b of store.blockers) bump(b.dependency_owner_or_team, null);

    const teams = new Map<string, RepoEntity>();
    for (const t of store.tasks) {
      if (!t.team) continue;
      const e = teams.get(t.team);
      if (e) e.mention_count++;
      else
        teams.set(t.team, {
          id: `team-${t.team}`,
          name: t.team,
          team: null,
          auto_created: false,
          mention_count: 1,
        });
    }

    return {
      documents,
      tasks,
      blockers,
      decisions,
      dependencies,
      persons: [...persons.values()],
      teams: [...teams.values()],
    };
  },

  /** Kho: kéo thanh tiến độ task (mock overlay). */
  async updateTaskProgress(taskId: string, progress: number) {
    await delay(120);
    repoProgress[taskId] = Math.max(0, Math.min(100, Math.round(progress)));
    store.audit.push(`task progress ${taskId} = ${repoProgress[taskId]}`);
  },

  /** Kho: đánh dấu blocker đã tháo gỡ (mock overlay). */
  async resolveBlocker(blockerId: string) {
    await delay(120);
    repoResolved[blockerId] = true;
    store.audit.push(`blocker resolved ${blockerId}`);
  },

  /** Kho: xoá 1 tài liệu gốc → cascade xoá task/blocker/decision sinh từ nó. */
  async deleteDocument(sourceId: string) {
    await delay(200);
    store.sources = store.sources.filter((s) => s.id !== sourceId);
    store.tasks = store.tasks.filter((t) => t.source_id !== sourceId);
    store.blockers = store.blockers.filter((b) => b.source_id !== sourceId);
    store.decisions = store.decisions.filter((d) => d.source_id !== sourceId);
    store.audit.push(`document deleted (cascade) ${sourceId}`);
  },

  /** GET /audit — Nhật ký hệ thống */
  async audit(): Promise<any[]> {
    await delay(100);
    return store.audit.map((log, idx) => {
      let event = "extraction_confirmed";
      let detail = log;
      if (log.startsWith("extract auto-committed")) {
        event = "extraction_confirmed";
      } else if (log.startsWith("extract")) {
        event = "source_created";
      } else if (log.startsWith("action created")) {
        event = "action_created";
      } else if (log.startsWith("record updated")) {
        event = "record_updated";
      } else if (log.startsWith("record deleted")) {
        event = "record_deleted";
      } else if (log.startsWith("task progress")) {
        event = "record_updated";
      } else if (log.startsWith("blocker resolved")) {
        event = "record_updated";
      } else if (log.startsWith("document deleted")) {
        event = "record_deleted";
      }
      return {
        id: `aud_${idx}`,
        event,
        detail,
        created_at: new Date(Date.now() - (store.audit.length - idx) * 60000).toISOString(),
      };
    });
  },

  /** GET /notifications — rủi ro high + at_risk do rule engine phát, đẩy chuông.
      watch KHÔNG đẩy (không làm phiền). id ổn định theo item → dedupe, giữ được
      trạng thái đã đọc qua các lần refetch. Hợp đồng: notifications.contract.md */
  async notifications(): Promise<NotificationsResponse> {
    await delay(200);
    const rank: Record<string, number> = { high: 0, at_risk: 1, watch: 2 };
    const items = evaluate()
      .filter((c) => c.level !== "watch")
      .sort((a, b) => rank[a.level] - rank[b.level])
      .map((c) => {
        const nid = `n:${c.item_kind}:${c.item_id}`;
        return {
          id: nid,
          level: c.level,
          title: `${c.title} — ${c.alert}`,
          source: "rule_engine" as const,
          created_at: new Date().toISOString(),
          read: readNotifs.has(nid),
          link: { item_kind: c.item_kind, item_id: c.item_id },
        };
      });
    return {
      notifications: items,
      unread_count: items.filter((i) => !i.read).length,
    };
  },

  /** POST /notifications/{id}/read — đánh dấu đã đọc. */
  async markNotificationRead(nid: string) {
    await delay(100);
    readNotifs.add(nid);
    return { id: nid, read: true as const };
  },

  /** demo.reset — về seed gốc. */
  async reset() {
    await delay(150);
    store = seed();
    repoProgress = {};
    repoResolved = {};
    readNotifs.clear();
  },
};
