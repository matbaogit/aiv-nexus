"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { api, type SearchResponse, type SourceCard } from "@/lib/api";
import {
  NO_EVIDENCE_MESSAGE,
  SEARCH_PLACEHOLDER,
  SEARCH_SUGGESTIONS,
  SOURCE_TYPE_LABEL,
} from "@/lib/wording";
import MockBadge from "@/components/common/MockBadge";
import { Card, CardBody } from "@/components/ui/card/Card";
import { Modal } from "@/components/ui/modal";
import Badge from "@/components/ui/badge/Badge";
import Button from "@/components/ui/button/Button";
import Input from "@/components/form/input/InputField";

/** Màn 3 — Memory: TRANG CHAT tra cứu institutional memory (Lead chốt theo mockup
    InstitutionalQA, 18/07 tối). Chat log chỉ ở CLIENT — mỗi câu hỏi vẫn là MỘT call
    POST /search độc lập, backend KHÔNG giữ ngữ cảnh hội thoại (nói rõ trên UI).
    Câu gợi ý = SEARCH_SUGGESTIONS (wording.ts — BA verify chạy trên seed, tránh
    refusal oan trước BGK). Câu refusal hiển thị ĐÚNG NGUYÊN VĂN NO_EVIDENCE_MESSAGE. */

interface ChatTurn {
  id: string;
  role: "user" | "assistant";
  text: string;
  res?: SearchResponse; // assistant: kèm sources/refusal
  error?: boolean;
  at: Date;
}

const WELCOME_PRINCIPLES = [
  "Tôi chỉ trả lời dựa trên thông tin có thực trong các trao đổi Zalo, biên bản họp và briefing volunteer đã lưu trữ.",
  "Mọi câu trả lời luôn đi kèm nguồn đối chiếu cụ thể.",
  `Không tìm thấy bằng chứng, tôi trả lời rõ: “${NO_EVIDENCE_MESSAGE}” — không phỏng đoán.`,
];

const fmtTime = (d: Date) =>
  d.toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" });

/** Render câu trả lời có mã trích dẫn [n] (v1.3.0): [n] → số bấm được → popup nguồn thứ n
    (sources[n-1]). n vượt phạm vi → bỏ (không hiện số rác). Text thường giữ nguyên. */
function renderWithCitations(
  text: string,
  sources: SourceCard[],
  onCite: (s: SourceCard) => void,
): ReactNode {
  return text.split(/(\[\d+\])/g).map((part, i) => {
    const m = part.match(/^\[(\d+)\]$/);
    if (!m) return part;
    const s = sources[parseInt(m[1], 10) - 1];
    return s ? (
      <button
        key={i}
        type="button"
        onClick={() => onCite(s)}
        title="Xem nguồn"
        className="mx-0.5 inline-flex items-center rounded bg-brand-50 px-1 align-super text-[10px] font-semibold text-brand-600 transition hover:bg-brand-100 dark:bg-brand-500/15 dark:text-brand-300 dark:hover:bg-brand-500/25"
      >
        {m[1]}
      </button>
    ) : null;
  });
}

export default function MemoryPage() {
  const [q, setQ] = useState("");
  const [turns, setTurns] = useState<ChatTurn[]>([]);
  const [busy, setBusy] = useState(false);
  const [provider, setProvider] = useState<string | null>(null);
  const [docCount, setDocCount] = useState<number | null>(null);
  // Popup "nguồn gốc": bấm 1 trích dẫn → xem toàn văn update gốc + tác giả.
  const [openSource, setOpenSource] = useState<SourceCard | null>(null);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [turns, busy]);

  // "Nguồn bằng chứng" — số thật từ pulse counts (additive), fail-soft ẩn số (codex).
  useEffect(() => {
    api
      .pulse()
      .then((p) => setDocCount(p.counts?.documents ?? null))
      .catch(() => setDocCount(null));
  }, []);

  const ask = async (question: string) => {
    const text = question.trim();
    if (!text || busy) return; // chặn double-submit
    setQ("");
    setBusy(true);
    const uid = `u-${Date.now()}`;
    setTurns((prev) => [...prev, { id: uid, role: "user", text, at: new Date() }]);
    try {
      const res = await api.search(text);
      if (res.provider) setProvider(res.provider);
      setTurns((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: "assistant",
          text: res.no_evidence ? NO_EVIDENCE_MESSAGE : (res.answer ?? ""),
          res,
          at: new Date(),
        },
      ]);
    } catch (e) {
      console.error(e); // giữ lỗi gốc để debug, KHÔNG hiện ra người dùng
      setTurns((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: "assistant",
          text: "Chưa tìm được câu trả lời, thử lại giúp mình nhé.",
          error: true,
          at: new Date(),
        },
      ]);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-theme-xl font-bold text-gray-800 dark:text-white/90">
          Memory
        </h1>
        <p className="mt-1.5 text-theme-xs text-gray-500 dark:text-gray-400">
          Hỏi về quyết định, người phụ trách, hay điều gì đang chặn việc — trả lời{" "}
          <strong>chỉ từ dữ liệu đã lưu</strong>, luôn kèm nguồn.
        </p>
      </div>

      <MockBadge />

      <div className="flex flex-col gap-5 lg:flex-row">
        {/* ── Cột trái: gợi ý câu hỏi + nguồn bằng chứng ─────────────── */}
        <aside className="w-full shrink-0 space-y-4 lg:w-80 order-2 lg:order-none">
          <Card
            className="transition-all duration-200 shadow-theme-sm hover:shadow-theme-md dark:!bg-gray-900/60 dark:!backdrop-blur-md aiv-card-sheen"
            style={{
              background: "linear-gradient(90deg, #FFF 0%, rgba(243, 238, 255, 0.60) 100%)",
              backdropFilter: "blur(20px)",
            }}
          >
            <CardBody>
              <p className="text-theme-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                Gợi ý câu hỏi tra cứu
              </p>
              <p className="mt-1 text-theme-xs text-gray-400">
                Thử nhấp vào các câu hỏi thực tế bên dưới:
              </p>
              <div className="mt-3 space-y-2.5">
                {SEARCH_SUGGESTIONS.map((s) => (
                  <button
                    key={s}
                    type="button"
                    disabled={busy}
                    onClick={() => void ask(s)}
                    className="w-full rounded-xl border border-gray-200 px-4 py-2.5 text-left text-theme-xs text-gray-600 outline-hidden transition-colors hover:border-brand-500 hover:text-brand-600 focus-visible:shadow-focus-ring disabled:opacity-50 dark:border-gray-700 dark:text-gray-300 dark:hover:border-brand-400 dark:hover:text-brand-300 cursor-pointer"
                  >
                    {s}
                  </button>
                ))}
              </div>
            </CardBody>
          </Card>

          <Card
            className="transition-all duration-200 shadow-theme-sm hover:shadow-theme-md dark:!bg-gray-900/60 dark:!backdrop-blur-md aiv-card-sheen"
            style={{
              background: "linear-gradient(90deg, #FFF 0%, rgba(243, 238, 255, 0.60) 100%)",
              backdropFilter: "blur(20px)",
            }}
          >
            <CardBody>
              <p className="text-theme-xs font-bold text-brand-600 dark:text-brand-400">
                Nguồn bằng chứng
              </p>
              <p className="mt-1 text-theme-xs leading-relaxed text-gray-500 dark:text-gray-400">
                Mỗi câu hỏi quét{" "}
                {docCount !== null ? (
                  <strong className="text-gray-700 dark:text-gray-200">
                    {docCount} bản ghi nguồn
                  </strong>
                ) : (
                  "toàn bộ bản ghi nguồn"
                )}{" "}
                (chat Zalo, biên bản họp, briefing volunteer), các quyết định
                chính thức và đầu việc đã lưu để làm cơ sở trả lời.
              </p>
              <p className="mt-2 text-theme-xs italic text-gray-400 dark:text-gray-500">
                Mỗi câu hỏi là một lượt tra cứu độc lập — hệ thống không giữ ngữ
                cảnh hội thoại.
              </p>
            </CardBody>
          </Card>
        </aside>

        {/* ── Cột phải: khung chat ───────────────────────────────────── */}
        <Card
          className="flex min-h-[540px] flex-1 flex-col transition-all duration-200 shadow-theme-sm dark:!bg-gray-900/60 dark:!backdrop-blur-md aiv-card-sheen order-1 lg:order-none"
          style={{
            background: "linear-gradient(90deg, #FFF 0%, rgba(243, 238, 255, 0.60) 100%)",
            backdropFilter: "blur(20px)",
          }}
        >
          {/* Header chat */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-100 px-6 py-4.5 dark:border-gray-800">
            <div className="flex items-center gap-3">
              <div className="flex-shrink-0 w-9 h-9 rounded-lg border border-brand-500/20 bg-brand-50 dark:bg-brand-950/30 overflow-hidden flex items-center justify-center shadow-sm">
                <img
                  src="/images/user/ma_cost1.png"
                  className="w-full h-full object-cover"
                  alt="AIV Logo"
                />
              </div>
              <div>
                <p className="text-theme-sm font-bold text-gray-800 dark:text-white/90">
                  AIV Nexus Institutional Memory
                </p>
                <span className="inline-flex items-center gap-1 text-theme-xs font-medium text-success-600 dark:text-success-400">
                  <span className="h-1.5 w-1.5 rounded-full bg-success-500" />
                  Chỉ trả lời có bằng chứng
                </span>
              </div>
            </div>
            {provider && (
              <Badge variant="light" color="light" size="sm">
                Model: {provider}
              </Badge>
            )}
          </div>

          {/* Log chat */}
          <div className="flex-grow space-y-6 overflow-y-auto px-6 py-6 min-h-[380px] max-h-[500px]">
            {/* Welcome — 3 nguyên tắc (văn mockup; câu refusal ĐÚNG nguyên văn hệ thống) */}
            <div className="flex gap-4 w-full justify-start items-start">
              <div className="flex-shrink-0 w-9 h-9 rounded-lg border border-brand-500/20 bg-brand-50 dark:bg-brand-950/30 overflow-hidden flex items-center justify-center shadow-sm">
                <img
                  src="/images/user/ma_cost1.png"
                  className="w-full h-full object-cover"
                  alt="AIV Logo"
                />
              </div>
              <div className="rounded-2xl px-4.5 py-3.5 text-theme-sm bg-white dark:bg-white/[0.03] border border-gray-100 dark:border-gray-800/80 text-gray-800 dark:text-gray-200 rounded-tl-none max-w-[92%] sm:max-w-[85%] shadow-theme-xs">
                <p className="text-theme-sm text-gray-700 dark:text-gray-200 leading-relaxed">
                  Xin chào! Tôi là <strong>AIV Nexus Institutional Memory</strong>.
                  Tôi giúp bạn tra cứu nhanh mọi quyết định, bối cảnh, trách nhiệm
                  phụ trách hoặc điểm nghẽn của tổ chức.
                </p>
                <p className="mt-2.5 text-theme-xs font-semibold text-gray-600 dark:text-gray-300">
                  Nguyên tắc vận hành của tôi:
                </p>
                <ul className="mt-1 list-disc space-y-1.5 pl-4 text-theme-xs text-gray-600 dark:text-gray-400">
                  {WELCOME_PRINCIPLES.map((p) => (
                    <li key={p}>{p}</li>
                  ))}
                </ul>
              </div>
            </div>

            {turns.map((t) =>
              t.role === "user" ? (
                <div key={t.id} className="flex justify-end w-full">
                  <div className="max-w-[85%] sm:max-w-[75%] rounded-2xl rounded-tr-none bg-brand-500 px-4.5 py-3 text-theme-sm text-white shadow-theme-xs">
                    <p className="leading-relaxed whitespace-pre-wrap">{t.text}</p>
                    <span className="mt-1 block text-right text-[10px] text-white/70">
                      {fmtTime(t.at)}
                    </span>
                  </div>
                </div>
              ) : (
                <div key={t.id} className="flex gap-4 w-full justify-start items-start">
                  <div className="flex-shrink-0 w-9 h-9 rounded-lg border border-brand-500/20 bg-brand-50 dark:bg-brand-950/30 overflow-hidden flex items-center justify-center shadow-sm">
                    <img
                      src="/images/user/ma_cost1.png"
                      className="w-full h-full object-cover"
                      alt="AIV Logo"
                    />
                  </div>
                  <div className="flex-grow max-w-[92%] sm:max-w-[85%] space-y-3">
                    <div
                      className={`rounded-2xl rounded-tl-none px-4.5 py-3.5 text-theme-sm border transition-all duration-200 shadow-theme-xs ${
                        t.res?.no_evidence
                          ? "border-warning-500/30 bg-warning-50 text-gray-800 dark:border-warning-500/20 dark:bg-warning-500/10 dark:text-gray-200"
                          : t.error
                            ? "border-error-500/30 bg-error-50 text-gray-800 dark:border-error-500/20 dark:bg-error-500/10 dark:text-gray-200"
                            : "bg-white border-gray-100 dark:bg-white/[0.03] dark:border-gray-800/80 text-gray-800 dark:text-gray-200"
                      }`}
                    >
                      <p className="leading-relaxed whitespace-pre-wrap">
                        {t.res && !t.res.no_evidence && t.res.sources.length > 0
                          ? renderWithCitations(t.text, t.res.sources, setOpenSource)
                          : t.text}
                      </p>
                      <span className="mt-1 block text-[10px] text-gray-400">
                        {fmtTime(t.at)}
                      </span>
                    </div>
                    {/* v1.3.0: trích dẫn giờ là số [n] BẤM ĐƯỢC ngay trong câu trả lời
                        (renderWithCitations) → popup nguồn; bỏ khối "Nguồn đối chiếu" list. */}
                  </div>
                </div>
              ),
            )}

            {busy && (
              <div className="flex gap-4 w-full justify-start items-center">
                <div className="flex-shrink-0 w-9 h-9 rounded-lg border border-brand-500/20 bg-brand-50 dark:bg-brand-950/30 overflow-hidden flex items-center justify-center shadow-sm">
                  <img
                    src="/images/user/ma_cost1.png"
                    className="w-full h-full object-cover"
                    alt="AIV Logo"
                  />
                </div>
                <div className="max-w-[60%] rounded-2xl rounded-tl-none bg-white dark:bg-white/[0.03] border border-gray-100 dark:border-gray-800/80 px-4.5 py-3.5 shadow-theme-xs">
                  <span className="inline-flex items-center gap-2 text-theme-xs text-gray-400">
                    <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-brand-500 border-t-transparent" />
                    Đang tra cứu bằng chứng…
                  </span>
                </div>
              </div>
            )}
            <div ref={endRef} />
          </div>

          {/* Ô nhập */}
          <div className="border-t border-gray-100 px-6 py-4.5 dark:border-gray-800">
            <div className="flex items-center gap-2.5 w-full">
              <div className="flex-1 min-w-0">
                <Input
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && void ask(q)}
                  placeholder={SEARCH_PLACEHOLDER}
                  className="w-full"
                />
              </div>
              <Button
                onClick={() => void ask(q)}
                loading={busy}
                disabled={!q.trim()}
                variant="primary"
                className="shrink-0 h-[42px] px-5 font-semibold text-theme-sm shadow-theme-xs cursor-pointer flex items-center justify-center gap-1.5"
                startIcon={
                  <svg
                    className="w-3.5 h-3.5"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.5"
                    viewBox="0 0 24 24"
                    xmlns="http://www.w3.org/2000/svg"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M6 12L3.269 3.126A59.768 59.768 0 0121.485 12 59.77 59.77 0 013.27 20.876L5.999 12zm0 0h7.5"
                    />
                  </svg>
                }
              >
                Hỏi
              </Button>
            </div>
          </div>
        </Card>
      </div>

      {/* Popup "nguồn gốc" — bấm 1 trích dẫn → toàn văn update gốc + tác giả + loại + ngày */}
      <Modal
        isOpen={openSource !== null}
        onClose={() => setOpenSource(null)}
        title="Nguồn gốc"
        description={
          openSource
            ? [
                SOURCE_TYPE_LABEL[openSource.type] ?? "Nguồn",
                openSource.author,
                openSource.created_at
                  ? new Date(openSource.created_at).toLocaleDateString("vi-VN")
                  : null,
              ]
                .filter(Boolean)
                .join(" · ")
            : ""
        }
        className="max-w-lg"
      >
        {openSource && (
          <div className="space-y-4">
            <div>
              <p className="mb-1.5 text-theme-xs font-semibold uppercase tracking-wide text-gray-400">
                Nội dung gốc
              </p>
              {openSource.content ? (
                <p className="whitespace-pre-wrap text-theme-sm leading-relaxed text-gray-700 dark:text-gray-300">
                  {openSource.content}
                </p>
              ) : (
                <p className="text-theme-sm italic text-gray-400">
                  Không có toàn văn nguồn cho mục này.
                </p>
              )}
            </div>
            <div>
              <p className="mb-1.5 text-theme-xs font-semibold uppercase tracking-wide text-gray-400">
                Đoạn được trích
              </p>
              <blockquote className="border-l-2 border-brand-500 pl-3.5 text-theme-sm italic leading-relaxed text-gray-600 dark:text-gray-400">
                “{openSource.quote}”
              </blockquote>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
