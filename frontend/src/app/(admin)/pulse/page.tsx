"use client";

import { useEffect, useMemo, useState, useRef } from "react";
import { api, type PulseResponse, type RiskCard, type RiskLevel } from "@/lib/api";
import { TASK_STATUS_LABEL } from "@/lib/wording";
import MockBadge from "@/components/common/MockBadge";
import { Card, CardBody } from "@/components/ui/card/Card";
import Badge from "@/components/ui/badge/Badge";
import Button from "@/components/ui/button/Button";
import ButtonGroup from "@/components/ui/button/ButtonGroup";
import { GridIcon } from "@/icons";
import RiskRow from "./RiskRow";
import FollowUpModal from "./FollowUpModal";
import Alert from "@/components/ui/alert/Alert";

const STATUS_TONE: Record<string, "success" | "primary" | "error" | "light"> = {
  done: "success",
  in_progress: "primary",
  blocked: "error",
  todo: "light",
};

/* Sắp xếp tất định phía FE — không tin ngầm thứ tự backend. Nặng trước. */
const LEVEL_RANK: Record<string, number> = { high: 0, at_risk: 1, watch: 2 };

/* Fix 19/07 chiều (Lead): task view hiển thị TOÀN BỘ task confirmed, không chỉ task có
   risk card — trước đó pill "Tất cả" đếm risk card task (6, trùng PAGE_SIZE) nhìn như
   "số task trên 1 trang" và danh sách ngắn làm mất phân trang. */
type ConfirmedTask = PulseResponse["confirmed_items"]["tasks"][number];
type TaskEntry = { task: ConfirmedTask; risk?: RiskCard };

/** Card task gọn cho task KHÔNG có rủi ro (task có risk card vẫn render RiskRow). */
function TaskLite({ t }: { t: ConfirmedTask }) {
  return (
    <Card
      className="transition-all duration-200 shadow-theme-sm hover:shadow-theme-md dark:!bg-gray-900/60 dark:!backdrop-blur-md"
      style={{
        background: "linear-gradient(90deg, #FFF 0%, rgba(243, 238, 255, 0.35) 100%)",
        backdropFilter: "blur(20px)",
      }}
    >
      <div className="flex items-start justify-between gap-3 px-5 pt-5">
        <h3 className="text-base font-bold text-gray-900 dark:text-white leading-snug">
          {t.title}
        </h3>
        <Badge variant="solid" color={STATUS_TONE[t.status] ?? "light"} size="sm">
          {TASK_STATUS_LABEL[t.status]}
        </Badge>
      </div>
      <CardBody className="pt-2 pb-4">
        <div className="flex flex-wrap gap-2 text-theme-xs text-gray-500 dark:text-gray-400">
          {t.owner && (
            <span>
              Người thực hiện:{" "}
              <strong className="text-gray-700 dark:text-gray-300">{t.owner}</strong>
            </span>
          )}
          {t.deadline_text && (
            <span>
              · Hạn:{" "}
              <strong className="text-gray-700 dark:text-gray-300">{t.deadline_text}</strong>
            </span>
          )}
        </div>
      </CardBody>
    </Card>
  );
}

/** Màn 2 — Pulse: danh sách rủi ro ưu tiên + tổng quan + việc đã ghi nhận. */
export default function PulsePage() {
  const [data, setData] = useState<PulseResponse | null>(null);
  const [modalCard, setModalCard] = useState<RiskCard | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<RiskLevel | null>(null);
  /* Scope MỘT dự án: chỉ Vietnam AI Innovation Challenge 2026 (đa chương trình = roadmap).
     Bỏ <select> giả cũ (state `program` không lọc gì) → indicator honest bên dưới.
     Lead 19/07 trưa: BỎ tiếp 2 select "ngày tạo" + "Ưu tiên/Tồn đọng" — toolbar gọn còn
     search + pill + chế độ xem; sort cố định ưu-tiên (tất định). */
  const [q, setQ] = useState("");
  const [viewMode, setViewMode] = useState<"active" | "confirmed">("active");

  /* Lịch (bắt đầu–kết thúc) đặt khi tạo việc, khoá theo id card → sống qua
     reload danh sách. FE-local, không đụng contract rủi ro của Đức. */
  const [schedules, setSchedules] = useState<
    Record<string, { start: string; end: string }>
  >({});
  const [loadedAt, setLoadedAt] = useState<Date | null>(null); // UI-UPGRADE A2

  const load = async () => {
    setError(null);
    try {
      setData(await api.pulse());
      setLoadedAt(new Date()); // UI-UPGRADE A2: mốc "đã quét lúc" = giờ tải dữ liệu thật
    } catch (e) {
      console.error(e);
      setError("Không tải được dữ liệu công việc, thử lại giúp mình nhé.");
    }
  };
  useEffect(() => {
    void load();
  }, []);

  /* Tự động hóa (IA 18/07 đêm): Pulse TỰ quét lại mỗi 60s — người dùng không phải
     bấm gì; banner hiện "đã quét lúc HH:MM" theo lần tải thật. Guard: bỏ qua khi
     tab ẩn hoặc lượt trước chưa xong; cleanup khi rời trang (codex). */
  const polling = useRef(false);
  useEffect(() => {
    const tick = async () => {
      if (document.hidden || polling.current) return;
      polling.current = true;
      try {
        await load();
      } finally {
        polling.current = false;
      }
    };
    const timer = setInterval(() => void tick(), 60_000);
    return () => clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 5000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const cards = data?.risk_cards ?? [];

  const counts = useMemo(() => {
    const c: Record<RiskLevel, number> = { high: 0, at_risk: 0, watch: 0 };
    for (const card of cards) c[card.level]++;
    return c;
  }, [cards]);
  /* Pill mức độ = "filter bên task" (Lead 19/07) → đếm RIÊNG card task; `counts` tổng
     (cả blocker) vẫn giữ cho banner calm — blocker high không được làm banner sai. */
  const taskCounts = useMemo(() => {
    const c: Record<RiskLevel, number> = { high: 0, at_risk: 0, watch: 0 };
    for (const card of cards) if (card.item_kind === "task") c[card.level]++;
    return c;
  }, [cards]);
  /* Task view = TOÀN BỘ task confirmed (fix 19/07 chiều) — ghép risk card (nếu có) theo id.
     Pill "Tất cả" đếm tập này, không đếm risk card. */
  const taskEntries: TaskEntry[] = useMemo(() => {
    const riskByTaskId: Record<string, RiskCard> = {};
    for (const c of cards) if (c.item_kind === "task") riskByTaskId[c.item_id] = c;
    return (data?.confirmed_items.tasks ?? []).map((t) => ({
      task: t,
      risk: riskByTaskId[t.id],
    }));
  }, [cards, data]);

  /* Lead 19/07 trưa — tách "Đang nghẽn" vs "Đã giải quyết". Schema v2 KHÔNG có trạng
     thái resolved cho blocker (engine phát card cho MỌI blocker confirmed), nên đây là
     SUY DIỄN HIỂN THỊ phía FE: blocker coi như đã giải quyết khi có affected_work và
     TẤT CẢ việc nó chặn (khớp title với confirmed tasks) đều done. Conservative:
     title không match / còn task chưa done / trùng tên mà 1 bản chưa done → vẫn đang
     nghẽn. Giới hạn biết trước (codex): task đổi tên sau khi blocker tạo, title chứa
     ";", task done nhầm — chấp nhận cho demo; lâu dài cần blocker lifecycle ở BE. */
  const taskStatusesByTitle = useMemo(() => {
    const m: Record<string, string[]> = {};
    for (const t of data?.confirmed_items.tasks ?? [])
      (m[t.title.trim().toLowerCase()] ??= []).push(t.status);
    return m;
  }, [data]);
  const isResolvedBlocker = (c: RiskCard) => {
    if (c.item_kind !== "blocker") return false;
    const works = (c.affected_work ?? "")
      .split(";")
      .map((w) => w.trim().toLowerCase())
      .filter(Boolean);
    if (works.length === 0) return false;
    return works.every((w) => {
      const sts = taskStatusesByTitle[w];
      return !!sts && sts.length > 0 && sts.every((s) => s === "done");
    });
  };
  /* Phân loại trên TOÀN BỘ card blocker (không chịu search) — KPI + số trên tab lấy
     từ đây; search chỉ lọc danh sách hiển thị. */
  const { openBlockers, resolvedBlockers } = useMemo(() => {
    const open: RiskCard[] = [];
    const resolved: RiskCard[] = [];
    for (const c of cards)
      if (c.item_kind === "blocker") (isResolvedBlocker(c) ? resolved : open).push(c);
    return { openBlockers: open, resolvedBlockers: resolved };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cards, taskStatusesByTitle]);
  const [blockerTab, setBlockerTab] = useState<"open" | "resolved">("open");

  /* UI_Pluse (Lead): tham chiếu 2 chiều blocker↔task NGAY TRÊN Pulse — khớp theo
     tên việc trong affected_work ↔ title card task (FE-only, không đổi contract).
     Bấm chip → cuộn tới card tương ứng. */
  const taskCardByTitle = useMemo(() => {
    const m: Record<string, { id: string; owner: string | null }> = {};
    for (const c of cards)
      if (c.item_kind === "task")
        m[c.title.trim().toLowerCase()] = { id: c.item_id, owner: c.owner ?? null };
    return m;
  }, [cards]);
  const blockedByTask = useMemo(() => {
    const m: Record<string, { id: string; title: string; owner: string | null }[]> = {};
    for (const c of cards)
      if (c.item_kind === "blocker" && c.affected_work)
        for (const w of c.affected_work.split(";").map((s) => s.trim()).filter(Boolean)) {
          const t = taskCardByTitle[w.toLowerCase()];
          if (t)
            (m[t.id] ??= []).push({
              id: c.item_id,
              title: c.title,
              owner: c.dependency_owner_or_team ?? null,
            });
        }
    return m;
  }, [cards, taskCardByTitle]);
  /* Lead 18/07: bấm reference (chip "Bị chặn bởi"/"Đang chặn") KHÔNG cuộn nữa mà LỌC hiển thị
     riêng CỤM liên quan (blocker + các việc nó chặn) cùng một khu vực. focusCluster nhận id bất
     kỳ (task hoặc blocker) → dựng tập id cụm quanh blocker liên quan. Bấm "Xem tất cả" để thoát. */
  const [focus, setFocus] = useState<{ label: string; ids: Set<string> } | null>(null);
  const [page, setPage] = useState(1);
  /* Lead 19/07: Pulse có 2 CHẾ ĐỘ hiển thị — "blockers" (mặc định, card điểm nghẽn) và
     "tasks" (dạng task, task bị chặn chỉ mang badge "Nghẽn"). Bấm KPI Điểm nghẽn →
     blockers; bấm pill mức độ → tasks. Thay cho Switch "Chỉ hiện điểm nghẽn" cũ. */
  const [display, setDisplay] = useState<"blockers" | "tasks">("blockers");
  /* Vào chế độ điểm nghẽn = reset sạch (filter/search/tab/focus) để số card khớp KPI. */
  const showBlockers = () => {
    setViewMode("active");
    setDisplay("blockers");
    setBlockerTab("open");
    setFilter(null);
    setQ("");
    setFocus(null);
  };
  const showTasks = (level: RiskLevel | null) => {
    setViewMode("active");
    setDisplay("tasks");
    setFilter(level);
    setFocus(null);
  };
  const focusCluster = (itemId: string) => {
    const card = cards.find((c) => c.item_id === itemId);
    const ids = new Set<string>([itemId]);
    const addAffected = (bc?: RiskCard) => {
      if (bc?.item_kind === "blocker" && bc.affected_work)
        for (const w of bc.affected_work.split(";").map((s) => s.trim()).filter(Boolean)) {
          const t = taskCardByTitle[w.toLowerCase()];
          if (t) ids.add(t.id);
        }
    };
    let label = card?.title ?? "Việc liên quan";
    if (card?.item_kind === "blocker") {
      addAffected(card); // blocker → các việc bị chặn
    } else if (card?.item_kind === "task") {
      // task → các blocker đang chặn nó (+ việc khác cùng blocker), lấy tên blocker làm nhãn
      const bs = blockedByTask[itemId] ?? [];
      if (bs[0]) label = bs[0].title;
      for (const b of bs) {
        ids.add(b.id);
        addAffected(cards.find((c) => c.item_kind === "blocker" && c.item_id === b.id));
      }
    }
    setFocus({ label, ids });
    setPage(1);
  };
  const clearFocus = () => setFocus(null);

  /* mock/engine đã sort nặng-trước; lọc theo pill mức độ + search tác vụ (UI_Pluse). */
  const matchQ = (c: RiskCard) => {
    const needle = q.trim().toLowerCase();
    if (!needle) return true;
    return [c.title, c.alert, c.source_quote, c.affected_work, c.owner, c.dependency_owner_or_team]
      .some((f) => (f ?? "").toLowerCase().includes(needle));
  };
  /* focus (bấm reference) OVERRIDE mọi filter — chỉ hiện đúng CỤM liên quan (risk cards).
     Blocker view = tab (đang nghẽn/đã giải quyết) + search. Task view đi pipeline riêng
     taskSorted bên dưới (trên taskEntries, không phải risk cards). */
  const visible = focus
    ? cards.filter((c) => focus.ids.has(c.item_id))
    : (blockerTab === "open" ? openBlockers : resolvedBlockers).filter(matchQ);
  /* Sort tất định trên BẢN SAO (không mutate), cố định "ưu tiên": mức độ giảm →
     tồn đọng lâu hơn trước. Tiebreak cuối: created_at, id. (Select sort đã bỏ 19/07.) */
  const dayVal = (c: RiskCard) => (Number.isFinite(c.created_days_ago) ? c.created_days_ago : 0);
  const sorted = [...visible].sort((a, b) => {
    const byLevel = (LEVEL_RANK[a.level] ?? 9) - (LEVEL_RANK[b.level] ?? 9);
    const byStale = dayVal(b) - dayVal(a);
    const tie = (a.created_at ?? "").localeCompare(b.created_at ?? "") || a.item_id.localeCompare(b.item_id);
    return byLevel || byStale || tie;
  });
  /* Task view: lọc pill mức độ (theo risk card nếu có) + search → sort tất định:
     có rủi ro nặng trước → tồn đọng lâu → việc thường (done xuống cuối) → title/id. */
  const matchQTask = (e: TaskEntry) => {
    const needle = q.trim().toLowerCase();
    if (!needle) return true;
    return [e.task.title, e.task.owner, e.task.deadline_text, e.risk?.alert, e.risk?.source_quote]
      .some((f) => (f ?? "").toLowerCase().includes(needle));
  };
  const taskRank = (e: TaskEntry) =>
    e.risk ? (LEVEL_RANK[e.risk.level] ?? 5) : e.task.status === "done" ? 8 : 5;
  const taskSorted = taskEntries
    .filter((e) => !filter || e.risk?.level === filter)
    .filter(matchQTask)
    .sort(
      (a, b) =>
        taskRank(a) - taskRank(b) ||
        (b.risk ? dayVal(b.risk) : 0) - (a.risk ? dayVal(a.risk) : 0) ||
        a.task.title.localeCompare(b.task.title) ||
        a.task.id.localeCompare(b.task.id),
    );
  /* Phân trang (Lead 18/07) — chia trang theo danh sách ĐANG hiển thị (task view đếm
     taskSorted, blocker/focus đếm sorted) — fix 19/07 chiều: trước đó luôn đếm risk
     cards nên task view ngắn mất phân trang. */
  const PAGE_SIZE = 6;
  const isTaskView = !focus && display === "tasks";
  const listLen = isTaskView ? taskSorted.length : sorted.length;
  const totalPages = Math.max(1, Math.ceil(listLen / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paged = sorted.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);
  const pagedTasks = taskSorted.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);
  const calm = counts.high === 0 && counts.at_risk === 0;
  const pct = data?.counts && data.counts.tasks_total > 0
    ? Math.round((data.counts.tasks_done / data.counts.tasks_total) * 100)
    : 0;
  const doneCount = data?.confirmed_items.tasks.length ?? 0;
  /* Đổi bộ lọc/tìm/focus/chế độ/tab → về trang 1 (không kẹt ở trang cũ vượt số trang mới). */
  useEffect(() => {
    setPage(1);
  }, [filter, q, focus, display, blockerTab]);

  return (
    <div className="space-y-6">
      {/* 1. Header Area: Title & Subtitle + Project Selector */}
      <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
        <div>
          <h1 className="text-theme-xl font-bold text-gray-800 dark:text-white/90">
            Quản lý công việc
          </h1>
        </div>
        {/* Scope MỘT dự án — indicator honest */}
        <div
          className="inline-flex h-10 items-center gap-2 rounded-xl border border-gray-200 bg-white px-3 text-theme-sm font-semibold text-gray-700 dark:border-gray-800 dark:bg-gray-900 dark:text-gray-300 shrink-0 self-start md:self-auto shadow-sm"
          title="Phạm vi hiện tại: một chương trình. Đa chương trình đang trong lộ trình phát triển."
        >
          <span className="h-2 w-2 shrink-0 rounded-full bg-brand-500" />
          <span className="truncate">Vietnam AI Innovation Challenge 2026 — Hà Nội</span>
          <span className="hidden shrink-0 rounded-md bg-gray-100 px-1.5 py-0.5 text-theme-xs font-medium text-gray-400 dark:bg-white/10 dark:text-gray-500 sm:inline ml-1">
            Đa chương trình: sắp có
          </span>
        </div>
      </div>

      <MockBadge />

      {error && (
        <div className="rounded-xl border border-error-500/40 bg-error-50 px-4 py-2.5 text-theme-sm text-gray-700 dark:bg-error-500/10 dark:text-gray-300">
          {error}{" "}
          <button
            type="button"
            onClick={() => void load()}
            className="text-brand-500 underline"
          >
            Tải lại
          </button>
        </div>
      )}

      {toast && (
        <div className="fixed top-20 right-6 z-[999999] w-full max-w-sm">
          <Alert
            variant="success"
            title="Đã tạo việc thành công"
            description={toast}
            onClose={() => setToast(null)}
            actions={[
              {
                label: "Đóng",
                onClick: () => setToast(null),
                primary: true,
              },
            ]}
          />
        </div>
      )}

      {/* 2. KPI Summary Cards (Lead 19/07): to & rõ hơn. "Điểm nghẽn" BẤM ĐƯỢC → về chế
          độ điểm nghẽn (mặc định) và reset sạch bộ lọc để số card khớp KPI; "Tiến độ" tĩnh. */}
      {data && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Card: Tiến độ */}
          <Card className="shadow-theme-xs border border-gray-150 bg-white/50 backdrop-blur-md dark:border-gray-800/80 dark:bg-gray-900/60 p-6">
            <CardBody className="p-0">
              <div className="flex items-start justify-between gap-2">
                <p className="text-theme-sm font-semibold uppercase tracking-wider text-gray-400 dark:text-gray-500">Tiến độ công việc</p>
                <span className="rounded-lg bg-brand-50 px-2.5 py-1 text-theme-xs font-bold text-brand-600 dark:bg-brand-500/10 dark:text-brand-400">
                  Hoạt động
                </span>
              </div>
              <div className="mt-4 flex items-baseline gap-3">
                <p className="text-title-md font-bold leading-none text-gray-800 dark:text-white/90">
                  {data.counts ? `${data.counts.tasks_done}/${data.counts.tasks_total}` : "—"}
                </p>
                {data.counts && data.counts.tasks_total > 0 && (
                  <span className="text-theme-xl font-bold tabular-nums text-brand-500">{pct}%</span>
                )}
              </div>
              {data.counts && data.counts.tasks_total > 0 && (
                <div className="mt-5 space-y-2">
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-gray-100 dark:bg-white/10">
                    <div className="h-full rounded-full bg-brand-500 transition-all" style={{ width: `${pct}%` }} />
                  </div>
                  <p className="text-theme-xs font-semibold text-gray-400">
                    Tỷ lệ việc đã hoàn thành trên tổng số việc
                  </p>
                </div>
              )}
            </CardBody>
          </Card>

          {/* Card: Điểm nghẽn — THẺ THÔNG BÁO tĩnh, đồng bộ style card Tiến độ.
              Lead 19/07 chiều: giữ chữ "Điểm nghẽn" (số đếm là BLOCKER — cái gây chặn;
              "việc bị chặn" là task bị ảnh hưởng, 1 nghẽn có thể chặn nhiều việc).
              [tú→nam] Bỏ vai trò filter (role/onClick/ring) — lọc dời xuống toolbar cho
              đúng: card thống kê chỉ để thông báo, không kiêm nút lọc. */}
          <Card className="shadow-theme-xs border border-gray-150 bg-white/50 backdrop-blur-md dark:border-gray-800/80 dark:bg-gray-900/60 p-6">
            <CardBody className="p-0">
              <div className="flex items-start justify-between gap-2">
                <p className="text-theme-sm font-semibold uppercase tracking-wider text-gray-400 dark:text-gray-500">
                  Điểm nghẽn hoạt động
                </p>
                <span className="rounded-lg bg-error-50 px-2.5 py-1 text-theme-xs font-bold text-error-600 dark:bg-error-500/10 dark:text-error-400">
                  Cần chú ý
                </span>
              </div>
              {/* Số chính = ĐANG bị chặn (phân loại FE từ risk cards) — không phải tổng thô
                  blockers_active của BE, vì tổng đó gồm cả blocker đã suy ra "đã giải quyết". */}
              <div className="mt-4 flex items-baseline gap-2">
                <p className="text-title-md font-bold leading-none text-error-500 dark:text-error-400">
                  {openBlockers.length}
                </p>
                <span className="text-theme-sm font-semibold text-gray-400">điểm nghẽn đang chặn việc</span>
                {resolvedBlockers.length > 0 && (
                  <span className="text-theme-sm font-semibold text-success-600 dark:text-success-500">
                    · {resolvedBlockers.length} đã giải quyết
                  </span>
                )}
              </div>
              <div className="mt-5 space-y-2">
                <div className="h-2.5 w-full bg-transparent" />
                <p className="text-theme-xs font-semibold text-gray-400">
                  Điểm nghẽn cần tháo gỡ để công việc đi tiếp
                </p>
              </div>
            </CardBody>
          </Card>
        </div>
      )}

      {/* 3. Main Filter & Display Control Toolbar */}
      {data && (
        <div className="space-y-4 rounded-2xl border border-gray-150 bg-gray-50/40 p-4 dark:border-gray-800 dark:bg-white/[0.02]">
          
          {/* Row 1: Main Search & Severity Level Pills */}
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between pb-3 border-b border-gray-150 dark:border-gray-800">
            {/* Left: Search box */}
            <div className="relative flex-1 md:max-w-md">
              <svg className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                <circle cx="11" cy="11" r="7" /><path strokeLinecap="round" d="m20 20-3.5-3.5" />
              </svg>
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Tìm kiếm tác vụ…"
                className="h-10 w-full rounded-xl border border-gray-250 bg-white pl-10 pr-3 text-theme-sm text-gray-700 outline-hidden focus:border-brand-500 dark:border-gray-750 dark:bg-gray-900 dark:text-gray-300"
              />
            </div>

            {/* Right: Severity Pills — "filter bên task" (Lead 19/07): đếm & lọc CARD TASK,
                bấm pill nào cũng chuyển sang task view (không hiện card điểm nghẽn nữa). */}
            {(taskEntries.length > 0 || cards.length > 0) && (
              <div className="flex flex-wrap items-center gap-2">
                {/* [tú→nam] Filter "Việc bị chặn" — dời TỪ card KPI xuống dãy pill tiện ích
                    này (card KPI giờ chỉ thông báo). Giữ logic showBlockers/display của Nam. */}
                <button
                  type="button"
                  onClick={showBlockers}
                  aria-pressed={viewMode === "active" && display === "blockers"}
                  className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-3.5 py-1.5 text-theme-xs font-semibold transition-colors cursor-pointer ${
                    viewMode === "active" && display === "blockers"
                      ? "bg-error-500 text-white border-error-500"
                      : "border-gray-250 bg-white text-gray-600 hover:border-error-400 hover:text-error-600 dark:border-gray-750 dark:bg-gray-900 dark:text-gray-300"
                  }`}
                >
                  Điểm nghẽn
                  <span className={`inline-flex h-4.5 min-w-4.5 items-center justify-center rounded-full px-1 text-[10px] font-bold tabular-nums ${
                    viewMode === "active" && display === "blockers" ? "bg-white/25" : "bg-gray-100 text-gray-500 dark:bg-white/10 dark:text-gray-400"
                  }`}>
                    {openBlockers.length}
                  </span>
                </button>
                <span className="mx-0.5 h-5 w-px shrink-0 bg-gray-200 dark:bg-gray-700" aria-hidden="true" />
                {(
                  [
                    /* Fix 19/07 chiều: "Tất cả" = TOÀN BỘ task trong data (không phải số
                       risk card — số đó trùng PAGE_SIZE nhìn như đếm theo trang). */
                    { k: null, label: "Tất cả", n: taskEntries.length, on: "bg-brand-500 text-white border-brand-500" },
                    { k: "high" as RiskLevel, label: "Nguy cấp", n: taskCounts.high, on: "bg-error-500 text-white border-error-500" },
                    { k: "at_risk" as RiskLevel, label: "Có rủi ro", n: taskCounts.at_risk, on: "bg-warning-500 text-white border-warning-500" },
                    { k: "watch" as RiskLevel, label: "Cần để ý", n: taskCounts.watch, on: "bg-gray-500 text-white border-gray-500" },
                  ] as { k: RiskLevel | null; label: string; n: number; on: string }[]
                ).map((p) => {
                  const active = viewMode === "active" && display === "tasks" && filter === p.k;
                  return (
                    <button
                      key={p.label}
                      type="button"
                      onClick={() => showTasks(p.k)}
                      aria-pressed={active}
                      className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-3.5 py-1.5 text-theme-xs font-semibold transition-colors cursor-pointer ${
                        active
                          ? p.on
                          : "border-gray-250 bg-white text-gray-600 hover:border-brand-400 hover:text-brand-600 dark:border-gray-750 dark:bg-gray-900 dark:text-gray-300"
                      }`}
                    >
                      {p.label}
                      <span className={`inline-flex h-4.5 min-w-4.5 items-center justify-center rounded-full px-1 text-[10px] font-bold tabular-nums ${
                        active ? "bg-white/25" : "bg-gray-100 text-gray-500 dark:bg-white/10 dark:text-gray-400"
                      }`}>
                        {p.n}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Row 2 (Lead 19/07 trưa): chỉ còn toggle Chế độ xem — dropdown "ngày tạo" +
              Select "Ưu tiên/Tồn đọng" đã BỎ theo yêu cầu, sort cố định ưu-tiên. */}
          <div className="flex items-center justify-end gap-2 pt-1">
            <span className="text-theme-xs text-gray-400 dark:text-gray-500 font-medium">Chế độ xem:</span>
            <ButtonGroup ariaLabel="Chế độ xem">
              <Button
                size="sm"
                variant={viewMode === "active" ? "secondary" : "outline"}
                iconOnly
                aria-label="Danh sách rủi ro"
                onClick={() => setViewMode("active")}
                startIcon={<GridIcon className="h-4 w-4" />}
              />
              <Button
                size="sm"
                variant={viewMode === "confirmed" ? "secondary" : "outline"}
                iconOnly
                aria-label="Việc đã ghi nhận"
                onClick={() => setViewMode("confirmed")}
                startIcon={
                  <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 6h16M4 12h16M4 18h16" />
                  </svg>
                }
              />
            </ButtonGroup>
          </div>

        </div>
      )}

      {/* Active risks view modes: active or confirmed */}
      {viewMode === "active" ? (
        <>
          {/* Trạng thái yên tâm: không có mức nặng nào */}
          {data && calm && cards.length > 0 && (
            <div className="rounded-xl border border-success-500/40 bg-success-25 px-4 py-3 text-theme-sm text-gray-700 dark:border-success-500/30 dark:bg-success-500/10 dark:text-gray-300">
              Mọi thứ đang trong tầm kiểm soát — chưa có việc nào nguy cấp hay có rủi
              ro.
            </div>
          )}

          {/* Tab Đang nghẽn / Đã giải quyết (Lead 19/07 trưa) — TÁCH BẠCH 2 tập dữ liệu,
              số trên tab là tổng thật (không chịu search). "Đã giải quyết" là suy diễn
              hiển thị: mọi việc bị chặn của blocker đều done (xem isResolvedBlocker). */}
          {!focus && display === "blockers" && cards.length > 0 && (
            <div className="flex flex-wrap items-center gap-2">
              {(
                [
                  { k: "open" as const, label: "Đang nghẽn", n: openBlockers.length, on: "bg-error-500 text-white border-error-500" },
                  { k: "resolved" as const, label: "Đã giải quyết", n: resolvedBlockers.length, on: "bg-success-500 text-white border-success-500" },
                ]
              ).map((t) => {
                const active = blockerTab === t.k;
                return (
                  <button
                    key={t.k}
                    type="button"
                    onClick={() => setBlockerTab(t.k)}
                    aria-pressed={active}
                    title={t.k === "resolved" ? "Suy ra từ trạng thái việc bị chặn: tất cả đã xong" : undefined}
                    className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-3.5 py-1.5 text-theme-xs font-semibold transition-colors cursor-pointer ${
                      active
                        ? t.on
                        : "border-gray-250 bg-white text-gray-600 hover:border-brand-400 hover:text-brand-600 dark:border-gray-750 dark:bg-gray-900 dark:text-gray-300"
                    }`}
                  >
                    {t.label}
                    <span className={`inline-flex h-4.5 min-w-4.5 items-center justify-center rounded-full px-1 text-[10px] font-bold tabular-nums ${
                      active ? "bg-white/25" : "bg-gray-100 text-gray-500 dark:bg-white/10 dark:text-gray-400"
                    }`}>
                      {t.n}
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          {/* Banner focus (Lead 18/07): bấm reference → xem riêng CỤM liên quan cùng khu vực này. */}
          {focus && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-brand-500/30 bg-brand-50 px-4 py-2.5 text-theme-sm dark:border-brand-500/30 dark:bg-brand-500/10">
              <span className="text-gray-700 dark:text-gray-300">
                Đang xem cụm liên quan:{" "}
                <strong className="text-brand-700 dark:text-brand-300">{focus.label}</strong>
                <span className="text-gray-400"> · {sorted.length} mục</span>
              </span>
              <button
                type="button"
                onClick={clearFocus}
                className="shrink-0 font-semibold text-brand-600 hover:underline dark:text-brand-400"
              >
                ✕ Xem tất cả
              </button>
            </div>
          )}

          {/* Danh sách — task view đổ TOÀN BỘ task (risk card → RiskRow, còn lại TaskLite);
              blocker view / focus giữ danh sách risk card như cũ. */}
          {isTaskView ? (
            taskSorted.length > 0 && (
              <div className="space-y-4">
                {pagedTasks.map((e) =>
                  e.risk ? (
                    <div key={`task-${e.task.id}`} id={`pulse-card-${e.task.id}`}>
                      <RiskRow
                        card={e.risk}
                        schedule={schedules[`task-${e.task.id}`]}
                        onFollowUp={setModalCard}
                        blockedBy={blockedByTask[e.task.id]}
                        blockedBadge
                        onJump={focusCluster}
                      />
                    </div>
                  ) : (
                    <div key={`task-${e.task.id}`} id={`pulse-card-${e.task.id}`}>
                      <TaskLite t={e.task} />
                    </div>
                  ),
                )}
              </div>
            )
          ) : (
            sorted.length > 0 && (
              <div className="space-y-4">
                {paged.map((c) => (
                  <div key={`${c.item_kind}-${c.item_id}`} id={`pulse-card-${c.item_id}`}>
                    <RiskRow
                      card={c}
                      schedule={schedules[`${c.item_kind}-${c.item_id}`]}
                      onFollowUp={setModalCard}
                      chipTargets={
                        c.item_kind === "blocker" && c.affected_work
                          ? Object.fromEntries(
                              c.affected_work
                                .split(";")
                                .map((w) => w.trim())
                                .filter(Boolean)
                                .map((w) => [w, taskCardByTitle[w.toLowerCase()]])
                                .filter(([, v]) => v),
                            )
                          : undefined
                      }
                      blockedBy={c.item_kind === "task" ? blockedByTask[c.item_id] : undefined}
                      blockedBadge={false}
                      resolved={c.item_kind === "blocker" && isResolvedBlocker(c)}
                      onJump={focusCluster}
                    />
                  </div>
                ))}
              </div>
            )
          )}

          {/* Phân trang (ẩn khi chỉ 1 trang) */}
          {totalPages > 1 && (
            <div className="flex items-center justify-center gap-3 pt-1">
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="inline-flex h-9 items-center rounded-lg border border-gray-200 bg-white px-3 text-theme-sm font-semibold text-gray-600 transition-colors hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-300 dark:hover:bg-white/5"
              >
                ‹ Trước
              </button>
              <span className="text-theme-sm font-semibold tabular-nums text-gray-500 dark:text-gray-400">
                Trang {safePage}/{totalPages}
              </span>
              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="inline-flex h-9 items-center rounded-lg border border-gray-200 bg-white px-3 text-theme-sm font-semibold text-gray-600 transition-colors hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-300 dark:hover:bg-white/5"
              >
                Sau ›
              </button>
            </div>
          )}

          {/* Danh sách rỗng — tách theo tab + tách "không có thật" vs "bị tìm kiếm che" */}
          {!focus && display === "blockers" && visible.length === 0 && cards.length > 0 && (
            (blockerTab === "open" ? openBlockers : resolvedBlockers).length === 0 ? (
              blockerTab === "open" ? (
                <div className="rounded-xl border border-success-500/40 bg-success-25 px-4 py-3 text-theme-sm text-gray-700 dark:border-success-500/30 dark:bg-success-500/10 dark:text-gray-300">
                  Không có điểm nghẽn nào đang chặn việc — mọi việc đang chạy thông.{" "}
                  <button
                    type="button"
                    onClick={() => showTasks(null)}
                    className="font-medium text-brand-600 hover:underline dark:text-brand-400"
                  >
                    Xem danh sách công việc
                  </button>
                </div>
              ) : (
                <p className="text-theme-sm text-gray-500 dark:text-gray-400">
                  Chưa ghi nhận điểm nghẽn nào đã giải quyết (tính theo: mọi việc bị chặn
                  của điểm nghẽn đó đều đã xong).
                </p>
              )
            ) : (
              <p className="text-theme-sm text-gray-500 dark:text-gray-400">
                Không tìm thấy điểm nghẽn nào khớp tìm kiếm hiện tại.{" "}
                <button
                  type="button"
                  onClick={() => setQ("")}
                  className="font-medium text-brand-600 hover:underline dark:text-brand-400"
                >
                  Xóa tìm kiếm
                </button>
              </p>
            )
          )}
          {isTaskView && taskSorted.length === 0 && taskEntries.length > 0 && (
            <p className="text-theme-sm text-gray-500 dark:text-gray-400">
              Không có việc nào khớp bộ lọc hiện tại.{" "}
              <button
                type="button"
                onClick={() => {
                  showTasks(null);
                  setQ("");
                }}
                className="font-medium text-brand-600 hover:underline dark:text-brand-400"
              >
                Xem tất cả việc
              </button>
            </p>
          )}

          {/* Chưa có dữ liệu gì (không rủi ro và cũng không có task nào) */}
          {data && cards.length === 0 && taskEntries.length === 0 && (
            <Card>
              <CardBody>
                <p className="text-theme-sm text-gray-500 dark:text-gray-400">
                  Chưa có rủi ro nào. Dán update ở Inbox để hệ thống bắt đầu theo
                  dõi.
                </p>
              </CardBody>
            </Card>
          )}
        </>
      ) : (
        /* Chế độ xem việc đã ghi nhận (Confirmed tasks) dạng card */
        <div className="space-y-4">
          {data && data.confirmed_items.tasks.length === 0 ? (
            <Card>
              <CardBody>
                <p className="text-theme-sm text-gray-500 dark:text-gray-400">
                  Chưa có việc nào đã được ghi nhận.
                </p>
              </CardBody>
            </Card>
          ) : (
            data?.confirmed_items.tasks.map((t) => (
              <Card
                key={t.id}
                className="transition-all duration-200 shadow-theme-sm hover:shadow-theme-md dark:!bg-gray-900/60 dark:!backdrop-blur-md aiv-card-sheen"
                style={{
                  background: "linear-gradient(90deg, #FFF 0%, rgba(243, 238, 255, 0.60) 100%)",
                  backdropFilter: "blur(20px)",
                }}
              >
                {/* Header: Tiêu đề + Badge trạng thái */}
                <div className="flex items-start justify-between gap-3 px-5 pt-5">
                  <h3 className="text-base font-bold text-gray-900 dark:text-white leading-snug">
                    {t.title}
                  </h3>
                  <Badge variant="solid" color={STATUS_TONE[t.status] ?? "light"} size="sm">
                    {TASK_STATUS_LABEL[t.status]}
                  </Badge>
                </div>

                <CardBody className="pt-2 pb-4">
                  <div className="flex flex-wrap gap-2 text-theme-xs text-gray-500 dark:text-gray-400">
                    {t.owner && (
                      <span>
                        Người thực hiện: <strong className="text-gray-700 dark:text-gray-300">{t.owner}</strong>
                      </span>
                    )}
                    {t.deadline_text && (
                      <span>
                        · Hạn: <strong className="text-gray-700 dark:text-gray-300">{t.deadline_text}</strong>
                      </span>
                    )}
                  </div>
                </CardBody>
              </Card>
            ))
          )}
        </div>
      )}

      <FollowUpModal
        card={modalCard}
        onClose={() => setModalCard(null)}
        onCreated={(m, sch) => {
          setToast(m);
          if (sch)
            setSchedules((s) => ({
              ...s,
              [sch.key]: { start: sch.start, end: sch.end },
            }));
          void load();
        }}
      />
    </div>
  );
}
