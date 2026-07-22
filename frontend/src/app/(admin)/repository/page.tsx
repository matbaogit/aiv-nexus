"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  api,
  type RepositorySnapshot,
  type RepoDocument,
  type RepoTask,
  type TaskStatus,
} from "@/lib/api";
import TaskFormModal from "./TaskFormModal";
import {
  AUTO_CREATED_LABEL,
  BLOCKER_RESOLVED_LABEL,
  BLOCKER_TYPE_LABEL,
  REPO_TAB_LABEL,
  SOURCE_TYPE_LABEL,
  TASK_STATUS_LABEL,
} from "@/lib/wording";
import MockBadge from "@/components/common/MockBadge";
import WhoIsWho from "./WhoIsWho";
import { Card, CardBody, CardFooter } from "@/components/ui/card/Card";
import { Modal } from "@/components/ui/modal";
import Badge from "@/components/ui/badge/Badge";
import Button from "@/components/ui/button/Button";
import ButtonGroup from "@/components/ui/button/ButtonGroup";
import Input from "@/components/form/input/InputField";
import {
  Table,
  TableBody,
  TableCell,
  TableEmpty,
  TableHeader,
  TableRow,
  TableWrap,
} from "@/components/ui/table";
import {
  AlertIcon,
  BoxIcon,
  CheckCircleIcon,
  DatabaseIcon,
  EyeIcon,
  FileIcon,
  GridIcon,
  GroupIcon,
  PencilIcon,
  PlusIcon,
  SearchIcon,
  UserIcon,
} from "@/icons";

type TabKey = keyof typeof REPO_TAB_LABEL;

/** Tông badge trạng thái task (dùng token semantic, không mã kỹ thuật). */
const STATUS_TONE: Record<TaskStatus, "success" | "primary" | "error" | "light"> = {
  done: "success",
  in_progress: "primary",
  blocked: "error",
  todo: "light",
};

/** Badge số lượng dạng thông báo màu đỏ của Design System. */
function CountBadge({ n }: { n: number }) {
  return (
    <span
      className={`inline-flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[9px] font-bold leading-none tabular-nums transition-colors ${
        n > 0
          ? "bg-error-500 text-white"
          : "bg-gray-200 text-gray-500 dark:bg-white/10 dark:text-gray-400"
      }`}
    >
      {n}
    </span>
  );
}

/** Nhãn nhóm nhỏ (UPPERCASE) cho side panel / card. */
function Kicker({ children }: { children: React.ReactNode }) {
  return (
    <span className="text-theme-xs font-semibold uppercase tracking-wide text-gray-400">
      {children}
    </span>
  );
}

/* Icon bằng chứng (tài liệu/trích dẫn nguồn) */
function EvidenceIcon() {
  return (
    <svg className="h-[18px] w-[18px]" viewBox="0 0 20 20" fill="none">
      <path
        d="M6 3.5h5L14.5 7v8.5a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1v-11a1 1 0 0 1 1-1Z"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
      <path d="M11 3.5V7h3.5M7.5 10.5h5M7.5 13h3.5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function IconToggle({
  icon,
  label,
  open,
  disabled,
  hasPopup,
  onClick,
}: {
  icon: React.ReactNode;
  label: string;
  open: boolean;
  disabled: boolean;
  hasPopup?: boolean;
  onClick: () => void;
}) {
  const base =
    "inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border transition";
  if (disabled) {
    return (
      <span
        aria-hidden="true"
        title={`${label} — chưa có cho mục này`}
        className={`${base} cursor-not-allowed border-gray-200 text-gray-300 dark:border-gray-800 dark:text-gray-700`}
      >
        {icon}
      </span>
    );
  }
  return (
    <button
      type="button"
      onClick={onClick}
      {...(hasPopup ? { "aria-haspopup": "dialog" } : { "aria-expanded": open })}
      aria-label={label}
      title={label}
      className={`${base} ${
        open
          ? "border-brand-500 bg-brand-50 text-brand-600 dark:border-brand-400 dark:bg-brand-500/15 dark:text-brand-300"
          : "border-gray-200 text-gray-500 hover:border-brand-300 hover:bg-brand-50 hover:text-brand-600 dark:border-gray-700 dark:text-gray-400 dark:hover:border-brand-500/50 dark:hover:bg-brand-500/10 dark:hover:text-brand-300"
      }`}
    >
      {icon}
    </button>
  );
}

/** Card rỗng khi tab không có dữ liệu / không khớp tìm kiếm. */
function EmptyCard({ children }: { children: string }) {
  return (
    <Card>
      <CardBody className="py-10 text-center text-theme-sm text-gray-500 dark:text-gray-400">
        {children}
      </CardBody>
    </Card>
  );
}

/**
 * Màn Kho Dữ Liệu Vận Hành — tra cứu/dọn dẹp mọi thực thể đã trích xuất
 * (báo cáo gốc, đầu việc, điểm nghẽn, quyết định, phụ thuộc, nhân sự, nhóm).
 * Layout do Lead dựng ở docs/mockup; bản này khoác đúng Design System AIV.
 * CR-025: API thật ĐÃ CÓ — GET /api/v1/repository (đòi session; FE login demo là qua).
 */
export default function RepositoryPage() {
  const [snap, setSnap] = useState<RepositorySnapshot | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<TabKey>("documents");
  const [q, setQ] = useState("");
  /* CR-036 §3 — tab Báo cáo gốc: lọc theo thời gian + sắp xếp + gom theo ngày (thuần FE) */
  const [docRange, setDocRange] = useState<"all" | "today" | "7d" | "30d">("all");
  const [docSort, setDocSort] = useState<"newest" | "oldest">("newest");
  const [docGroup, setDocGroup] = useState(true);
  const [selectedDoc, setSelectedDoc] = useState<RepoDocument | null>(null);
  const [evidenceDoc, setEvidenceDoc] = useState<{ title: string; content: string } | null>(null);
  /* CR-032 — form Tạo/Cập nhật công việc theo mockup BA (không field trạng thái) */
  const [taskForm, setTaskForm] = useState<
    { mode: "create" } | { mode: "edit"; task: RepoTask } | null
  >(null);
  const [notice, setNotice] = useState<string | null>(null);
  useEffect(() => {
    if (!notice) return;
    const t = setTimeout(() => setNotice(null), 5000);
    return () => clearTimeout(t);
  }, [notice]);

  const load = async () => {
    setError(null);
    try {
      setSnap(await api.repository());
    } catch (e) {
      console.error(e); // giữ lỗi gốc để debug, KHÔNG hiện ra người dùng
      setError("Không tải được kho dữ liệu, thử lại giúp mình nhé.");
    }
  };
  useEffect(() => {
    void load();
  }, []);

  /* Deep-link 18/07 tối (luồng Lead: "việc đã có → bấm mở luôn chi tiết"):
     /repository?focus=<kind>:<id> từ chip ở Trợ lý thông tin — mở đúng tab, cuộn tới
     và làm nổi bản ghi rồi xoá param khỏi URL. Đọc location trong effect (client-only)
     thay vì useSearchParams để khỏi bọc Suspense cả trang. */
  const [focusId, setFocusId] = useState<string | null>(null);
  useEffect(() => {
    const raw = new URLSearchParams(window.location.search).get("focus");
    if (!raw) return;
    const [kind, id] = raw.split(":");
    if (!id || !(kind in REPO_TAB_LABEL)) return;
    setTab(kind as TabKey);
    setFocusId(id);
    window.history.replaceState(null, "", window.location.pathname);
  }, []);
  useEffect(() => {
    if (!focusId || !snap) return;
    document.getElementById(`repo-${focusId}`)?.scrollIntoView({ behavior: "smooth", block: "center" });
    const t = setTimeout(() => setFocusId(null), 4000); // tắt viền nổi sau 4s
    return () => clearTimeout(t);
  }, [focusId, snap, tab]);

  const match = (...fields: (string | null | undefined)[]) =>
    !q.trim() ||
    fields.some((f) => (f ?? "").toLowerCase().includes(q.trim().toLowerCase()));

  const view = useMemo(() => {
    if (!snap) return null;
    return {
      documents: snap.documents.filter((d) => match(d.title, d.content, d.team, d.author)),
      tasks: snap.tasks.filter((t) => match(t.title, t.owner, t.team)),
      blockers: snap.blockers.filter((b) => match(b.title, b.affected_work, b.owner)),
      decisions: snap.decisions.filter((d) => match(d.title, d.rationale, d.decided_by)),
      dependencies: snap.dependencies.filter((d) => match(d.blocked_task, d.waiting_on, d.owner)),
      persons: snap.persons.filter((p) => match(p.name, p.team)),
      teams: snap.teams.filter((t) => match(t.name)),
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [snap, q]);

  /* CR-036 §3 — dựng view tab Báo cáo gốc: filter khoảng thời gian (theo NGÀY local
     người dùng, không theo UTC) → sort created_at → gom nhóm theo ngày. Docs đã sort
     nên cùng-ngày luôn liền kề — gom tuần tự là đủ, không cần Map. */
  const docView = useMemo(() => {
    if (!view) return null;
    const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
    const DAY = 86_400_000;
    const today = startOfDay(new Date());
    let docs = view.documents;
    if (docRange !== "all") {
      const days = { today: 1, "7d": 7, "30d": 30 }[docRange];
      const cutoff = today - (days - 1) * DAY;
      docs = docs.filter((d) => new Date(d.created_at).getTime() >= cutoff);
    }
    docs = [...docs].sort((a, b) => {
      const diff = new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
      return docSort === "newest" ? diff : -diff;
    });
    const dayLabel = (iso: string) => {
      const d = startOfDay(new Date(iso));
      if (d === today) return "Hôm nay";
      if (d === today - DAY) return "Hôm qua";
      return new Date(iso).toLocaleDateString("vi-VN");
    };
    const groups: { label: string; docs: RepoDocument[] }[] = [];
    for (const doc of docs) {
      const label = docGroup ? dayLabel(doc.created_at) : "";
      const last = groups[groups.length - 1];
      if (last && last.label === label) last.docs.push(doc);
      else groups.push({ label, docs: [doc] });
    }
    return { total: docs.length, groups };
  }, [view, docRange, docSort, docGroup]);

  const counts = snap && {
    documents: snap.documents.length,
    tasks: snap.tasks.length,
    blockers: snap.blockers.length,
    decisions: snap.decisions.length,
    dependencies: snap.dependencies.length,
    persons: snap.persons.length,
    teams: snap.teams.length,
  };

  const tabs: { key: TabKey; icon: React.ReactNode }[] = [
    { key: "documents", icon: <FileIcon className="h-4 w-4" /> },
    { key: "tasks", icon: <CheckCircleIcon className="h-4 w-4" /> },
    { key: "blockers", icon: <AlertIcon className="h-4 w-4" /> },
    { key: "decisions", icon: <BoxIcon className="h-4 w-4" /> },
    { key: "dependencies", icon: <GridIcon className="h-4 w-4" /> },
    { key: "persons", icon: <UserIcon className="h-4 w-4" /> },
    { key: "teams", icon: <GroupIcon className="h-4 w-4" /> },
  ];

  /* ── Mutations — CR-025: nối API THẬT có sẵn, không endpoint ghi mới ──
     - progress KHÔNG có trong DB: slider quy % → status rồi PATCH records/tasks;
       reload hiện lại giá trị quy đổi TỪ status (100/50/25/0) — có chủ đích.
     - "Đánh dấu đã tháo gỡ": ẨN (schema chưa có trạng thái resolved; DELETE thì
       phản bội institutional memory) — roadmap CR-025.
     - Xoá tài liệu gốc: BỎ — source_documents BẤT BIẾN (immutability trigger). */
  const progressToStatus = (p: number): TaskStatus =>
    p >= 100 ? "done" : p >= 50 ? "in_progress" : p >= 25 ? "blocked" : "todo";
  const setProgress = (taskId: string, progress: number) => {
    const status = progressToStatus(progress);
    setSnap((s) =>
      s ? { ...s, tasks: s.tasks.map((t) => (t.id === taskId ? { ...t, progress, status } : t)) } : s,
    );
    api.patchRecord("tasks", taskId, { status }).catch((e: unknown) => {
      console.error(e);
      setError("Chưa lưu được tiến độ, thử lại giúp mình nhé.");
      void load(); // rollback optimistic về trạng thái DB thật
    });
  };

  const fmtDate = (iso: string) => new Date(iso).toLocaleDateString("vi-VN");

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-theme-xl font-bold text-gray-800 dark:text-white/90">
            <DatabaseIcon className="h-5 w-5 text-brand-500" />
            Kho Dữ Liệu Vận Hành
          </h1>
          <p className="mt-1.5 text-theme-xs text-gray-500 dark:text-gray-400">
            Tra cứu, kiểm tra và dọn dẹp thông tin, tài liệu gốc và đầu việc đã
            trích xuất trong hệ thống.
          </p>
        </div>
        {/* Tra cứu thuộc nhóm Dữ liệu (IA 18/07 đêm) — lối tắt hỏi AI trên chính kho này */}
        <Link
          href="/memory"
          className="relative overflow-hidden inline-flex items-center gap-2 rounded-xl bg-gradient-secondary hover:bg-gradient-secondary-hover border border-brand-200 dark:border-brand-500/30 px-4 py-2.5 text-theme-xs font-bold shadow-theme-xs hover:scale-[1.02] transition-all duration-300 cursor-pointer group"
        >
          <img
            src="/nexus icon pixel.svg"
            className="w-5.5 h-5.5 object-contain group-hover:scale-110 group-hover:rotate-6 transition-all duration-300"
            alt="Mascot"
          />
          <span className="text-gradient-secondary">Tra cứu trong kho dữ liệu</span>
          <svg
            className="w-3.5 h-3.5 text-brand-deep dark:text-brand-300 group-hover:translate-x-1 transition-transform duration-300"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            viewBox="0 0 24 24"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3" />
          </svg>
        </Link>
      </div>

      <MockBadge />

      {error && (
        <div className="rounded-xl border border-error-500/40 bg-error-50 px-4 py-2.5 text-theme-sm text-gray-700 dark:bg-error-500/10 dark:text-gray-300">
          {error}{" "}
          <button type="button" onClick={() => void load()} className="text-brand-500 underline">
            Tải lại
          </button>
        </div>
      )}

      {notice && (
        <div className="rounded-xl border border-success-500/40 bg-success-50 px-4 py-2.5 text-theme-sm text-gray-700 dark:bg-success-500/10 dark:text-gray-300">
          {notice}
        </div>
      )}

      {/* Thanh tìm kiếm trong kho */}
      <div className="relative max-w-md">
        <SearchIcon className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
        <Input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Tìm nhanh trong kho…"
          className="pl-10"
        />
      </div>

      {/* Tab chọn loại — pill, mỗi nút kèm số lượng */}
      <div className="-mx-1 overflow-x-auto px-1 pb-1">
        <ButtonGroup ariaLabel="Chọn loại dữ liệu">
          {tabs.map(({ key, icon }) => {
            const active = tab === key;
            const count = counts ? counts[key] : 0;
            return (
              <Button
                key={key}
                variant={active ? "secondary" : "outline"}
                size="sm"
                aria-pressed={active}
                onClick={() => {
                  setTab(key);
                  setSelectedDoc(null);
                }}
                startIcon={icon}
                endIcon={<CountBadge n={count} />}
              >
                {REPO_TAB_LABEL[key]}
              </Button>
            );
          })}
        </ButtonGroup>
      </div>

      <div className="space-y-4">
        {/* Cột chính (Full Width) */}
        <div className="space-y-4">
          {!view ? (
            <EmptyCard>Đang tải kho…</EmptyCard>
          ) : (
            <>
              {/* 1 — BÁO CÁO GỐC · CR-036 §3: toolbar lọc thời gian + sắp xếp + gom ngày */}
              {tab === "documents" && (
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <ButtonGroup ariaLabel="Lọc báo cáo theo thời gian">
                    {(
                      [
                        ["all", "Tất cả"],
                        ["today", "Hôm nay"],
                        ["7d", "7 ngày"],
                        ["30d", "30 ngày"],
                      ] as const
                    ).map(([key, label]) => (
                      <Button
                        key={key}
                        size="sm"
                        variant={docRange === key ? "secondary" : "outline"}
                        aria-pressed={docRange === key}
                        onClick={() => setDocRange(key)}
                      >
                        {label}
                      </Button>
                    ))}
                  </ButtonGroup>
                  <div className="flex items-center gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      aria-label="Đổi chiều sắp xếp theo thời gian"
                      onClick={() => setDocSort((s) => (s === "newest" ? "oldest" : "newest"))}
                    >
                      {docSort === "newest" ? "↓ Mới nhất trước" : "↑ Cũ nhất trước"}
                    </Button>
                    <Button
                      size="sm"
                      variant={docGroup ? "secondary" : "outline"}
                      aria-pressed={docGroup}
                      onClick={() => setDocGroup((g) => !g)}
                    >
                      Gom theo ngày
                    </Button>
                  </div>
                </div>
              )}
              {tab === "documents" &&
                docView &&
                (docView.total === 0 ? (
                  <EmptyCard>
                    {docRange === "all"
                      ? "Không tìm thấy tài liệu gốc nào."
                      : "Không có báo cáo nào trong khoảng thời gian này."}
                  </EmptyCard>
                ) : (
                  <div className="space-y-3">
                    {docView.groups.map((g) => (
                      <div key={g.label || "flat"} className="space-y-3">
                        {g.label && (
                          <div className="flex items-center gap-3 pt-1">
                            <Kicker>{g.label}</Kicker>
                            <span className="text-theme-xs tabular-nums text-gray-400">
                              {g.docs.length} báo cáo
                            </span>
                            <div className="h-px flex-1 bg-gray-200 dark:bg-gray-800" />
                          </div>
                        )}
                        {g.docs.map((doc) => (
                      <div key={doc.id} id={`repo-${doc.id}`}
                           className={focusId === doc.id ? "rounded-2xl ring-2 ring-brand-500 ring-offset-2 dark:ring-offset-gray-950" : undefined}>
                      <Card
                        className="transition-all duration-200 shadow-theme-sm hover:shadow-theme-md dark:!bg-gray-900/60 dark:!backdrop-blur-md aiv-card-sheen"
                        style={{
                          background: "linear-gradient(90deg, #FFF 0%, rgba(243, 238, 255, 0.60) 100%)",
                          backdropFilter: "blur(20px)",
                        }}
                      >
                        <CardBody className="flex items-start justify-between gap-4">
                          <div className="min-w-0 space-y-1.5">
                            <div className="flex flex-wrap items-center gap-2">
                              <Badge color="primary" variant="light" size="sm">
                                {SOURCE_TYPE_LABEL[doc.type]}
                              </Badge>
                              {doc.team && (
                                <Badge color="light" size="sm">
                                  {doc.team}
                                </Badge>
                              )}
                            </div>
                            <h4 className="font-semibold text-gray-800 dark:text-white/90">
                              {doc.title}
                            </h4>
                            <p className="text-theme-xs text-gray-400">
                              {doc.author ? (
                                <>
                                  Đăng bởi{" "}
                                  <strong className="text-gray-500 dark:text-gray-300">
                                    {doc.author}
                                  </strong>{" "}
                                  ·{" "}
                                  </>
                              ) : null}
                              {fmtDate(doc.created_at)}
                            </p>
                            <p className="line-clamp-2 max-w-xl text-theme-sm text-gray-600 dark:text-gray-400">
                              {doc.content}
                            </p>
                          </div>
                          <div className="flex shrink-0 items-center gap-2">
                            <Button
                              size="sm"
                              variant="outline"
                              iconOnly
                              aria-label="Xem chi tiết báo cáo gốc"
                              startIcon={<EyeIcon className="h-4 w-4" />}
                              onClick={() => setSelectedDoc(doc)}
                            />
                            {/* CR-025: KHÔNG có nút xoá nguồn — source bất biến, là điểm trust khi demo */}
                          </div>
                        </CardBody>
                      </Card>
                      </div>
                        ))}
                      </div>
                    ))}
                  </div>
                ))}

              {/* 2 — ĐẦU VIỆC (card, có tiến độ) */}
              {tab === "tasks" && (
                <div className="flex justify-end">
                  <Button
                    size="sm"
                    startIcon={<PlusIcon className="h-4 w-4" />}
                    onClick={() => setTaskForm({ mode: "create" })}
                  >
                    Tạo công việc
                  </Button>
                </div>
              )}
              {tab === "tasks" &&
                (view.tasks.length === 0 ? (
                  <EmptyCard>Không tìm thấy đầu việc nào.</EmptyCard>
                ) : (
                  <div className="space-y-4">
                    {view.tasks.map((t) => (
                      <div key={t.id} id={`repo-${t.id}`}
                           className={focusId === t.id ? "rounded-2xl ring-2 ring-brand-500 ring-offset-2 dark:ring-offset-gray-950" : undefined}>
                      <Card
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
                          <Badge variant="solid" color={STATUS_TONE[t.status]} size="sm">
                            {TASK_STATUS_LABEL[t.status]}
                          </Badge>
                        </div>

                        <CardBody className="pt-2 pb-4 space-y-3">
                          <div className="flex flex-wrap gap-2 text-theme-xs text-gray-500 dark:text-gray-400">
                            {t.owner && <span>Người thực hiện: <strong className="text-gray-700 dark:text-gray-300">{t.owner}</strong></span>}
                            {t.team && <span>· Nhóm: <strong className="text-gray-700 dark:text-gray-300">{t.team}</strong></span>}
                            {t.start_at && <span>· Bắt đầu: <strong className="text-gray-700 dark:text-gray-300">{fmtDate(t.start_at)}</strong></span>}
                            {t.deadline_text && <span>· Hạn: <strong className="text-gray-700 dark:text-gray-300">{t.deadline_text}</strong></span>}
                          </div>

                          {/* CR-032: mô tả từ form Tạo/Cập nhật công việc (task AI không có) */}
                          {t.description && (
                            <p className="line-clamp-2 text-theme-xs text-gray-500 dark:text-gray-400">
                              {t.description}
                            </p>
                          )}

                          {/* Progress Slider */}
                          <div className="flex items-center gap-3 border-t border-gray-100/60 pt-3 dark:border-gray-800">
                            <span className="text-theme-xs font-semibold text-gray-500 shrink-0">Tiến độ:</span>
                            <input
                              type="range"
                              min={0}
                              max={100}
                              value={t.progress}
                              onChange={(e) => setProgress(t.id, Number(e.target.value))}
                              aria-label={`Tiến độ ${t.title}`}
                              className="h-1.5 w-full max-w-xs cursor-pointer appearance-none rounded-full bg-gray-200 accent-brand-500 dark:bg-gray-700"
                            />
                            <span className="text-theme-xs font-bold tabular-nums text-brand-600 dark:text-brand-400">
                              {t.progress}%
                            </span>
                          </div>
                        </CardBody>

                        <CardFooter>
                          <div className="flex items-center gap-2">
                            <IconToggle
                              icon={<EvidenceIcon />}
                              label="Xem bằng chứng"
                              open={evidenceDoc?.content === t.source_quote}
                              disabled={!t.source_quote}
                              hasPopup
                              onClick={() => setEvidenceDoc({ title: t.title, content: t.source_quote! })}
                            />
                            {/* CR-032: mở form Cập nhật công việc (mockup BA) */}
                            <IconToggle
                              icon={<PencilIcon className="h-[18px] w-[18px]" />}
                              label="Sửa công việc"
                              open={taskForm?.mode === "edit" && taskForm.task.id === t.id}
                              disabled={false}
                              hasPopup
                              onClick={() => setTaskForm({ mode: "edit", task: t })}
                            />
                          </div>
                        </CardFooter>
                      </Card>
                      </div>
                    ))}
                  </div>
                ))}

              {/* 3 — ĐIỂM NGHẼN */}
              {tab === "blockers" &&
                (view.blockers.length === 0 ? (
                  <EmptyCard>Không tìm thấy điểm nghẽn nào.</EmptyCard>
                ) : (
                  <div className="space-y-4">
                    {view.blockers.map((b) => (
                      <div key={b.id} id={`repo-${b.id}`}
                           className={focusId === b.id ? "rounded-2xl ring-2 ring-brand-500 ring-offset-2 dark:ring-offset-gray-950" : undefined}>
                      <Card
                        className="transition-all duration-200 shadow-theme-sm hover:shadow-theme-md dark:!bg-gray-900/60 dark:!backdrop-blur-md aiv-card-sheen"
                        style={{
                          background: "linear-gradient(90deg, #FFF 0%, rgba(243, 238, 255, 0.60) 100%)",
                          backdropFilter: "blur(20px)",
                        }}
                      >
                        {/* Header: Tiêu đề + Trạng thái Resolved */}
                        <div className="flex items-start justify-between gap-3 px-5 pt-5">
                          <h3 className="text-base font-bold text-gray-900 dark:text-white leading-snug">
                            {b.title}
                          </h3>
                          <Badge variant="solid" color={b.resolved ? "success" : "warning"} size="sm">
                            {b.resolved ? BLOCKER_RESOLVED_LABEL.resolved : BLOCKER_RESOLVED_LABEL.active}
                          </Badge>
                        </div>

                        <CardBody className="pt-2 pb-4 space-y-3">
                          <div className="flex flex-wrap gap-2 text-theme-xs text-gray-500 dark:text-gray-400">
                            <span>Phân loại: <strong className="text-gray-700 dark:text-gray-300">{BLOCKER_TYPE_LABEL[b.type]}</strong></span>
                            {b.team && <span>· Nhóm: <strong className="text-gray-700 dark:text-gray-300">{b.team}</strong></span>}
                          </div>

                          <div className="text-theme-xs text-gray-600 dark:text-gray-400 border-t border-gray-100/60 pt-3 dark:border-gray-800">
                            <span className="font-bold text-error-600 dark:text-error-400">Ảnh hưởng: </span>
                            {b.affected_work.split(";").map((w) => w.trim()).filter(Boolean).join(" · ")}
                          </div>
                        </CardBody>

                        <CardFooter>
                          <div className="flex items-center gap-2">
                            <IconToggle
                              icon={<EvidenceIcon />}
                              label="Xem bằng chứng"
                              open={evidenceDoc?.content === b.source_quote}
                              disabled={!b.source_quote}
                              hasPopup
                              onClick={() => setEvidenceDoc({ title: b.title, content: b.source_quote! })}
                            />
                          </div>
                          <span className="text-theme-xs text-gray-500 dark:text-gray-400 ml-auto font-medium">
                            Phụ trách tháo gỡ: <strong className="text-gray-700 dark:text-gray-300">{b.owner ?? "—"}</strong>
                          </span>
                        </CardFooter>
                      </Card>
                      </div>
                    ))}
                  </div>
                ))}

              {/* 4 — QUYẾT ĐỊNH */}
              {tab === "decisions" &&
                (view.decisions.length === 0 ? (
                  <EmptyCard>Không tìm thấy quyết định nào.</EmptyCard>
                ) : (
                  <div className="space-y-4">
                    {view.decisions.map((d) => (
                      <div key={d.id} id={`repo-${d.id}`}
                           className={focusId === d.id ? "rounded-2xl ring-2 ring-brand-500 ring-offset-2 dark:ring-offset-gray-950" : undefined}>
                      <Card
                        className="transition-all duration-200 shadow-theme-sm hover:shadow-theme-md dark:!bg-gray-900/60 dark:!backdrop-blur-md aiv-card-sheen"
                        style={{
                          background: "linear-gradient(90deg, #FFF 0%, rgba(243, 238, 255, 0.60) 100%)",
                          backdropFilter: "blur(20px)",
                        }}
                      >
                        {/* Header: Tiêu đề + Người quyết định */}
                        <div className="flex items-start justify-between gap-3 px-5 pt-5">
                          <h3 className="text-base font-bold text-gray-900 dark:text-white leading-snug">
                            {d.title}
                          </h3>
                          {d.decided_by && (
                            <Badge variant="solid" color="primary" size="sm">
                              Bởi: {d.decided_by}
                            </Badge>
                          )}
                        </div>

                        <CardBody className="pt-2 pb-4 space-y-3">
                          {d.rationale && (
                            <p className="text-theme-sm text-gray-700 dark:text-gray-300 leading-relaxed">
                              <span className="font-bold text-amber-600 dark:text-amber-400">Lý do:</span> {d.rationale}
                            </p>
                          )}
                        </CardBody>

                        <CardFooter>
                          <div className="flex items-center gap-2">
                            <IconToggle
                              icon={<EvidenceIcon />}
                              label="Xem bằng chứng"
                              open={evidenceDoc?.content === d.source_quote}
                              disabled={!d.source_quote}
                              hasPopup
                              onClick={() => setEvidenceDoc({ title: d.title, content: d.source_quote! })}
                            />
                          </div>
                          <span className="text-theme-xs text-gray-400 dark:text-gray-500 ml-auto font-medium">
                            Tạo ngày: {fmtDate(d.created_at)}
                          </span>
                        </CardFooter>
                      </Card>
                      </div>
                    ))}
                  </div>
                ))}

              {/* 5 — PHỤ THUỘC */}
              {tab === "dependencies" &&
                (view.dependencies.length === 0 ? (
                  <EmptyCard>Không tìm thấy mối phụ thuộc nào.</EmptyCard>
                ) : (
                  <div className="space-y-4">
                    {view.dependencies.map((dep) => (
                      <Card
                        key={dep.id}
                        className="transition-all duration-200 shadow-theme-sm hover:shadow-theme-md dark:!bg-gray-900/60 dark:!backdrop-blur-md aiv-card-sheen"
                        style={{
                          background: "linear-gradient(90deg, #FFF 0%, rgba(243, 238, 255, 0.60) 100%)",
                          backdropFilter: "blur(20px)",
                        }}
                      >
                        {/* Header: Tác vụ bị chặn */}
                        <div className="flex items-start justify-between gap-3 px-5 pt-5">
                          <h3 className="text-base font-bold text-gray-900 dark:text-white leading-snug">
                            {dep.blocked_task}
                          </h3>
                          <Badge variant="solid" color="error" size="sm">
                            Đang bị chặn
                          </Badge>
                        </div>

                        <CardBody className="pt-2 pb-4 space-y-3">
                          <div className="flex items-center gap-2 text-theme-sm text-gray-700 dark:text-gray-300">
                            <span>Đang chờ đầu ra từ:</span>
                            <strong className="text-gray-900 dark:text-white bg-gray-100 dark:bg-white/10 px-2 py-0.5 rounded-lg">
                              {dep.waiting_on}
                            </strong>
                          </div>
                        </CardBody>

                        <CardFooter>
                          <div className="flex items-center gap-2">
                            <IconToggle
                              icon={<EvidenceIcon />}
                              label="Xem bằng chứng"
                              open={evidenceDoc?.content === dep.source_quote}
                              disabled={!dep.source_quote}
                              hasPopup
                              onClick={() => setEvidenceDoc({ title: dep.blocked_task, content: dep.source_quote! })}
                            />
                          </div>
                          <span className="text-theme-xs text-gray-500 dark:text-gray-400 ml-auto font-medium">
                            Người tháo gỡ: <strong className="text-gray-700 dark:text-gray-300">{dep.owner ?? "—"}</strong>
                          </span>
                        </CardFooter>
                      </Card>
                    ))}
                  </div>
                ))}

              {/* UI-UPGRADE C7: Ma Trận Trách Nhiệm — ai đang cầm việc gì (từ snapshot có sẵn) */}
              {tab === "persons" && snap && <WhoIsWho tasks={snap.tasks} />}

              {/* 6 — NHÂN SỰ · 7 — NHÓM (cùng layout thẻ) */}
              {(tab === "persons" || tab === "teams") &&
                (() => {
                  const list = tab === "persons" ? view.persons : view.teams;
                  if (list.length === 0)
                    return (
                      <EmptyCard>
                        {tab === "persons"
                          ? "Không tìm thấy nhân sự nào."
                          : "Không tìm thấy nhóm nào."}
                      </EmptyCard>
                    );
                  return (
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                      {list.map((e) => (
                        <Card
                          key={e.id}
                          className="transition-all duration-200 shadow-theme-sm hover:shadow-theme-md dark:!bg-gray-900/60 dark:!backdrop-blur-md aiv-card-sheen"
                          style={{
                            background: "linear-gradient(90deg, #FFF 0%, rgba(243, 238, 255, 0.60) 100%)",
                            backdropFilter: "blur(20px)",
                          }}
                        >
                          <CardBody className="space-y-2">
                            <div className="flex items-center justify-between gap-2">
                              <h4 className="font-semibold text-gray-800 dark:text-white/90 text-theme-sm">
                                {e.name}
                              </h4>
                              {e.auto_created && (
                                <Badge color="primary" variant="light" size="sm">
                                  {AUTO_CREATED_LABEL}
                                </Badge>
                              )}
                            </div>
                            {e.team && (
                              <p className="text-theme-xs text-gray-500 dark:text-gray-400">
                                Thuộc nhóm:{" "}
                                <strong className="text-gray-700 dark:text-gray-300">
                                  {e.team}
                                </strong>
                              </p>
                            )}
                            <p className="border-t border-gray-100 pt-2 text-theme-xs text-gray-400 dark:border-gray-800">
                              Được nhắc trong {e.mention_count} báo cáo
                            </p>
                          </CardBody>
                        </Card>
                      ))}
                    </div>
                  );
                })()}
            </>
          )}
        </div>
      </div>

      {/* Hộp thoại xem chi tiết báo cáo gốc */}
      <Modal
        isOpen={selectedDoc !== null}
        onClose={() => setSelectedDoc(null)}
        title={selectedDoc?.title ?? "Chi tiết báo cáo"}
        className="max-w-2xl"
        footer={
          <Button variant="outline" onClick={() => setSelectedDoc(null)}>
            Đóng
          </Button>
        }
      >
        {selectedDoc && (
          <div className="space-y-4">
            <div className="flex flex-wrap gap-2 text-theme-xs text-gray-500 dark:text-gray-400">
              {selectedDoc.author && (
                <span>
                  Người báo cáo: <strong className="text-gray-700 dark:text-gray-300">{selectedDoc.author}</strong>
                </span>
              )}
              <span>· Tạo ngày: <strong className="text-gray-700 dark:text-gray-300">{fmtDate(selectedDoc.created_at)}</strong></span>
            </div>

            <div className="max-h-[50vh] overflow-y-auto whitespace-pre-wrap border-t border-gray-100 pt-4 text-theme-sm leading-relaxed text-gray-600 dark:border-gray-800 dark:text-gray-400">
              {selectedDoc.content}
            </div>

            <p className="text-theme-xs italic text-gray-400 dark:text-gray-500 border-t border-gray-100 pt-3 dark:border-gray-800">
              Tài liệu gốc là bất biến — chỉ các record trích xuất mới sửa/xóa được (hậu kiểm ở Inbox).
            </p>
          </div>
        )}
      </Modal>

      {/* Hộp thoại xem bằng chứng */}
      <Modal
        isOpen={evidenceDoc !== null}
        onClose={() => setEvidenceDoc(null)}
        title={evidenceDoc?.title ?? "Chi tiết bằng chứng"}
        className="max-w-lg"
        footer={
          <Button variant="outline" onClick={() => setEvidenceDoc(null)}>
            Đóng
          </Button>
        }
      >
        {evidenceDoc && (
          <div>
            <Kicker>Bằng chứng từ nguồn</Kicker>
            <blockquote className="border-l-2 border-gray-300 bg-gray-50 px-3 py-2 text-theme-xs italic text-gray-600 dark:border-gray-700 dark:bg-white/[0.03] dark:text-gray-400 mt-2">
              “{evidenceDoc.content}”
            </blockquote>
          </div>
        )}
      </Modal>

      {/* CR-032 — Tạo mới / Cập nhật công việc theo mockup BA (không field trạng thái) */}
      <TaskFormModal
        open={taskForm !== null}
        mode={taskForm?.mode ?? "create"}
        task={taskForm?.mode === "edit" ? taskForm.task : null}
        persons={snap?.persons ?? []}
        onClose={() => setTaskForm(null)}
        onSaved={(msg) => {
          setNotice(msg);
          void load();
        }}
      />
    </div>
  );
}
