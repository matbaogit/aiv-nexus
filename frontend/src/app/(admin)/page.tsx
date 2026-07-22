"use client";

import { useState, useRef, useEffect } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { api, type ExtractLink, type ExtractResponse, type ExtractionResult, type SourceType } from "@/lib/api";
import {
  BLOCKER_TYPE_LABEL,
  EXTRACTION_GROUPS,
  INBOX_CTA,
  INBOX_CTA_HINT,
  INBOX_TEMPLATES,
  RECORD_BADGE,
  TASK_STATUS_LABEL,
} from "@/lib/wording";
import MockBadge from "@/components/common/MockBadge";
import { Card, CardHeader, CardBody } from "@/components/ui/card/Card";
import Badge from "@/components/ui/badge/Badge";
import Button from "@/components/ui/button/Button";
import Alert from "@/components/ui/alert/Alert";

const SAMPLE =
  "Team Truyền thông đã hoàn thiện bộ poster và standee cho D-Day. Nhưng chưa gửi nhà in được vì đang chờ Đối tác chốt logo nhà tài trợ, hạn thứ Năm. Nếu trễ thì việc đặt in standee, backdrop và dựng sơ đồ khu thi đấu LED tầng 1 sẽ bị lùi theo.";

/** Trích dẫn nguồn — nền phớt + gạch trái, đọc rõ đây là câu lấy từ nguồn. */
function Quote({ children }: { children: string }) {
  return (
    <blockquote className="mt-2 border-l-2 border-brand-500 bg-gray-50 px-3 py-1.5 text-theme-xs italic text-gray-500 dark:bg-white/[0.03] dark:text-gray-400">
      “{children}”
    </blockquote>
  );
}

interface ChatMessage {
  id: string;
  sender: "user" | "ai";
  text?: string;
  timestamp: Date;
  extraction?: ExtractionResult;
  committed?: boolean;
  provider?: string;
  recordIds?: { tasks: string[]; blockers: string[]; decisions: string[] };
  /** Tham chiếu blocker↔task đã link (IA 18/07) — hiển thị dưới từng blocker. */
  links?: ExtractLink[];
  /** Blocker trùng blocker đã có trong kho (dedupe merged) — badge "Đã có trong kho". */
  reused?: { id: string; title: string }[];
  /** Guard chống trùng: task/quyết định trùng title → tái dùng bản cũ trong kho. */
  reusedTasks?: { id: string; title: string }[];
  reusedDecisions?: { id: string; title: string }[];
  /** id tài liệu nguồn đã lưu (source_documents) — link "Nguồn đã lưu" về Kho. */
  sourceId?: string;
  steps?: string[];
  isTyping?: boolean;
  error?: string;
}

/** Màn 1 — Inbox: paste update → extraction auto-committed (CR-015). */
export default function InboxPage() {
  const [content, setContent] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: "welcome",
      sender: "ai",
      text: "Chào bạn! Tôi là AIV Nexus. Hãy nhập hoặc dán nội dung cập nhật dự án, tin nhắn hoặc biên bản họp vào đây. Tôi sẽ tự động trích xuất việc cần làm, vướng mắc và quyết định, rồi lưu vào bộ nhớ tổ chức.",
      timestamp: new Date(),
    },
  ]);
  const [busy, setBusy] = useState(false);
  const [typingStep, setTypingStep] = useState(0);
  /* P0.5 — Sửa task inline (hậu kiểm CR-015: PATCH /records/tasks, chỉ field nghiệp vụ) */
  const [editTask, setEditTask] = useState<{
    msgId: string; id: string; title: string; owner: string; deadline: string;
  } | null>(null);
  const [editBusy, setEditBusy] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);
  /* 18/07 tối (luồng Lead): tin nhắn THIẾU thông tin → manager bổ sung ngay cho vướng mắc
     (bên giữ điều kiện, hạn) — PATCH hậu kiểm CR-015, KHÔNG phải approve-gate trước lưu. */
  const [editBlocker, setEditBlocker] = useState<{
    msgId: string; id: string; title: string; owner: string; deadline: string;
  } | null>(null);
  const [isFullScreen, setIsFullScreen] = useState(false);
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    setMounted(true);
  }, []);
  /* Full màn hình: card là `fixed inset-0` nhưng bị KẸT trong stacking context của
     `.dot-surface` (isolation:isolate) → sidebar/header (root context) nổi đè lên.
     Bật class `body.chat-full-screen` → CSS (globals) ẩn sidebar+header + gỡ lề,
     để card phủ trọn màn. Gỡ class khi thoát/unmount. */
  useEffect(() => {
    document.body.classList.toggle("chat-full-screen", isFullScreen);
    return () => document.body.classList.remove("chat-full-screen");
  }, [isFullScreen]);
  /* Upload biên bản họp — ĐỌC FILE CỤC BỘ (FileReader), không upload server; đổ text
     vào ô nhập + đánh dấu nguồn meeting_note. Giới hạn .txt/.md ≤200KB (codex). */
  const [srcType, setSrcType] = useState<SourceType | undefined>(undefined);
  const [fileError, setFileError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const readNoteFile = (f: File | undefined) => {
    setFileError(null);
    if (!f) return;
    if (!/\.(txt|md)$/i.test(f.name)) {
      setFileError("Chỉ nhận file .txt hoặc .md.");
      return;
    }
    if (f.size > 200 * 1024) {
      setFileError("File lớn quá (giới hạn 200KB) — cắt bớt giúp mình nhé.");
      return;
    }
    const reader = new FileReader();
    reader.onerror = () => setFileError("Chưa đọc được file, thử lại giúp mình nhé.");
    reader.onload = () => {
      setContent(String(reader.result ?? ""));
      setSrcType("meeting_note");
    };
    reader.readAsText(f);
  };

  // Tự động co giãn chiều cao của textarea theo nội dung nhập vào
  useEffect(() => {
    const tx = textareaRef.current;
    if (!tx) return;
    tx.style.height = "auto";
    tx.style.height = `${Math.min(tx.scrollHeight, 160)}px`;
  }, [content]);

  const saveEditTask = async () => {
    if (!editTask || editBusy || !editTask.title.trim()) return;
    setEditBusy(true);
    setEditError(null);
    const patch = {
      title: editTask.title.trim(),
      owner: editTask.owner.trim() || null,
      deadline_text: editTask.deadline.trim() || null,
    };
    try {
      await api.patchRecord("tasks", editTask.id, patch);
      setMessages((prev) =>
        prev.map((m) =>
          m.id !== editTask.msgId || !m.extraction
            ? m
            : {
                ...m,
                extraction: {
                  ...m.extraction,
                  tasks: m.extraction.tasks.map((t) =>
                    t.id === editTask.id ? { ...t, ...patch } : t,
                  ),
                },
              },
        ),
      );
      setEditTask(null);
    } catch (e) {
      console.error(e);
      setEditError("Chưa lưu được chỉnh sửa, thử lại giúp mình nhé.");
    } finally {
      setEditBusy(false);
    }
  };

  const saveEditBlocker = async () => {
    if (!editBlocker || editBusy || !editBlocker.title.trim()) return;
    setEditBusy(true);
    setEditError(null);
    const patch = {
      title: editBlocker.title.trim(),
      dependency_owner_or_team: editBlocker.owner.trim() || null,
      deadline_text: editBlocker.deadline.trim() || null,
    };
    try {
      await api.patchRecord("blockers", editBlocker.id, patch);
      setMessages((prev) =>
        prev.map((m) =>
          m.id !== editBlocker.msgId || !m.extraction
            ? m
            : {
                ...m,
                extraction: {
                  ...m.extraction,
                  blockers: m.extraction.blockers.map((b) =>
                    b.id === editBlocker.id ? { ...b, ...patch } : b,
                  ),
                },
              },
        ),
      );
      setEditBlocker(null);
    } catch (e) {
      console.error(e);
      setEditError("Chưa lưu được chỉnh sửa, thử lại giúp mình nhé.");
    } finally {
      setEditBusy(false);
    }
  };

  const chatContainerRef = useRef<HTMLDivElement>(null);

  // Auto-scroll chat to the bottom when messages or typing step changes
  useEffect(() => {
    if (chatContainerRef.current) {
      chatContainerRef.current.scrollTop = chatContainerRef.current.scrollHeight;
    }
  }, [messages, typingStep]);

  const extract = async () => {
    if (busy || !content.trim()) return;
    const userText = content;
    setContent(""); // clear input area
    setBusy(true);

    // 1. Add user message
    const userMsgId = `user-${Date.now()}`;
    const userMsg: ChatMessage = {
      id: userMsgId,
      sender: "user",
      text: userText,
      timestamp: new Date(),
    };

    // 2. Add temporary AI typing message
    const typingMsgId = `typing-${Date.now()}`;
    const typingMsg: ChatMessage = {
      id: typingMsgId,
      sender: "ai",
      isTyping: true,
      timestamp: new Date(),
    };

    setMessages((prev) => [...prev, userMsg, typingMsg]);
    setTypingStep(0);

    // Start interval to progress typing step
    let stepCount = 0;
    const interval = setInterval(() => {
      stepCount = Math.min(stepCount + 1, 4);
      setTypingStep(stepCount);
    }, 1000);

    try {
      const response = await api.extract(userText, srcType);
      setSrcType(undefined); // nguồn file chỉ áp cho lượt này

      // Add final AI message and remove typing message
      const aiMsg: ChatMessage = {
        id: `ai-${Date.now()}`,
        sender: "ai",
        extraction: response.extraction,
        committed: response.committed,
        provider: response.provider,
        recordIds: response.record_ids,
        links: response.links,
        reused: response.reused_blockers,
        reusedTasks: response.reused_tasks,
        reusedDecisions: response.reused_decisions,
        sourceId: response.source_id,
        steps: [
          "Đọc & phân tích cấu trúc câu tiếng Việt",
          "Trích xuất việc đã hoàn thành, việc cần làm, vướng mắc, quyết định",
          "Đối chiếu chéo và loại trùng lặp",
          "Đồng bộ hóa dữ liệu — lưu tự động thành công",
          "Sẵn sàng hiển thị trên Pulse & Memory"
        ],
        timestamp: new Date(),
      };

      setMessages((prev) => {
        return prev.filter((m) => m.id !== typingMsgId).concat(aiMsg);
      });
    } catch (e) {
      console.error(e); // giữ lỗi gốc để debug, KHÔNG hiện ra người dùng (BA-D-012)
      // LUÔN dùng câu tiếng Việt cố định — không rò e.message thô ra UI.
      const errMsg = "Chưa trích xuất được update, thử lại giúp mình nhé.";
      const errorMsg: ChatMessage = {
        id: `ai-err-${Date.now()}`,
        sender: "ai",
        error: errMsg,
        timestamp: new Date(),
      };
      setMessages((prev) => {
        return prev.filter((m) => m.id !== typingMsgId).concat(errorMsg);
      });
    } finally {
      clearInterval(interval);
      setBusy(false);
    }
  };

  /** Hậu kiểm CR-015: gỡ record vừa lưu (audit record_deleted phía backend). */
  const remove = async (messageId: string, kind: "tasks" | "blockers" | "decisions", id: string) => {
    try {
      // Kind số nhiều xuyên suốt (RecordKind) — khớp cả http lẫn mock, hết landmine seam-flip
      await api.deleteRecord(kind, id);
      
      setMessages((prev) =>
        prev.map((msg) => {
          if (msg.id !== messageId || !msg.extraction) return msg;
          const ex = msg.extraction;
          return {
            ...msg,
            extraction: {
              ...ex,
              [kind]: ex[kind].filter((r: any) => r.id !== id),
            } as typeof ex,
            recordIds: msg.recordIds
              ? {
                  ...msg.recordIds,
                  [kind]: msg.recordIds[kind].filter((rid: string) => rid !== id),
                }
              : undefined,
          };
        })
      );
    } catch (e) {
      console.error(e);
      // Giữ lỗi gốc để debug, không hiện alert thô tục cho người dùng
    }
  };

  const typingSteps = [
    "Nhận văn bản nguồn và làm sạch dữ liệu...",
    "Phân tích cú pháp ngôn ngữ tiếng Việt...",
    "Trích xuất việc cần làm, vướng mắc, quyết định...",
    "Đối chiếu với dữ liệu hiện có để tránh trùng lặp...",
    "Đang ghi nhận tự động vào bộ nhớ tổ chức..."
  ];
  return (
    // Lead 18/07 tối: khung chat QUÁ NHỎ — thu khoảng chết (gap 6→3, chừa 96px thay
    // 125px), mobile tối thiểu 560px; màn lớn chat ăn trọn phần còn lại viewport.
    <div className="flex flex-col gap-3 lg:h-[calc(100dvh-124px)] lg:overflow-hidden">
      <MockBadge />

      <div
        className={
          isFullScreen
            ? "fixed inset-0 z-[100000] bg-white dark:bg-gray-950 flex flex-col h-dvh w-screen"
            : "flex flex-col flex-1 min-h-[560px] lg:min-h-0 rounded-2xl border border-gray-200 bg-white/70 shadow-theme-md dark:border-gray-800 dark:bg-gray-900/80 backdrop-blur-md overflow-hidden"
        }
      >
        {/* Header chat */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-100 px-6 py-4.5 dark:border-gray-800 bg-white/40 dark:bg-gray-900/40">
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
                AIV Nexus · Trợ lý AI
              </p>
              <span className="inline-flex items-center gap-1 text-theme-xs font-medium text-success-600 dark:text-success-400">
                <span className="h-1.5 w-1.5 rounded-full bg-success-500 animate-pulse" />
                Tự động phân loại & ghi nhận
              </span>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {/* Mở rộng / Thu nhỏ full màn hình */}
            <button
              type="button"
              onClick={() => setIsFullScreen(!isFullScreen)}
              title={isFullScreen ? "Thu nhỏ cửa sổ" : "Mở rộng full màn hình"}
              className="flex items-center gap-1.5 px-3 py-1.5 text-theme-xs font-semibold text-gray-500 hover:text-brand-500 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-white/5 dark:hover:text-white border border-gray-200 dark:border-gray-800 rounded-lg transition-colors cursor-pointer"
            >
              {isFullScreen ? (
                <>
                  <svg className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M9 9L4 4m0 0l5 0M4 4l0 5M15 9l5-5m0 0l-5 0m5 0l0 5M9 15l-5 5m0 0l5 0m-5 0l0-5M15 15l5 5m0 0l-5 0m5 0l0-5" />
                  </svg>
                  <span className="hidden sm:inline">Thu nhỏ</span>
                </>
              ) : (
                <>
                  <svg className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M4 8V4m0 0h4M4 4l5 5M20 8V4m0 0h-4M20 4l-5 5M4 16v4m0 0h4M4 20l5-5M20 16v4m0 0h-4M20 20l-5-5" />
                  </svg>
                  <span className="hidden sm:inline">Mở rộng</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Messages List Area */}
        <div
          ref={chatContainerRef}
          className="flex-grow overflow-y-auto p-6 space-y-6 scroll-smooth"
        >
          {messages.map((msg) => {
            const isAI = msg.sender === "ai";
            return (
              <div
                key={msg.id}
                className={`flex gap-4 w-full ${
                  isAI ? "justify-start" : "justify-end"
                }`}
              >
                {/* AI Avatar */}
                {isAI && (
                  <div className="flex-shrink-0 w-9 h-9 rounded-lg border border-brand-500/20 bg-brand-50 dark:bg-brand-950/30 overflow-hidden flex items-center justify-center shadow-sm">
                    <img
                      src="/images/user/ma_cost1.png"
                      className="w-full h-full object-cover"
                      alt="AIV Logo"
                    />
                  </div>
                )}

                {/* Message Bubble Container */}
                <div
                  className={`rounded-2xl px-4.5 py-3.5 text-theme-sm transition-all duration-200 w-auto leading-relaxed shadow-theme-xs ${
                    isAI
                      ? "bg-white dark:bg-white/[0.03] border border-gray-100 dark:border-gray-800/80 text-gray-800 dark:text-gray-200 rounded-tl-none max-w-[92%] sm:max-w-[85%]"
                      : "bg-brand-500 text-white rounded-tr-none max-w-[85%] sm:max-w-[75%] px-4.5 py-3"
                  }`}
                >
                  {/* Normal Text */}
                  {msg.text && <p className="leading-relaxed whitespace-pre-wrap">{msg.text}</p>}

                  {/* Error State */}
                  {msg.error && (
                    <div className="text-error-500 font-medium">
                      ✕ {msg.error}
                    </div>
                  )}

                  {/* Typing State */}
                  {msg.isTyping && (
                    <div className="space-y-3 min-w-[280px]">
                      <div className="flex items-center gap-2">
                        <div className="flex space-x-1">
                          <span className="w-1.5 h-1.5 bg-brand-500 rounded-full animate-bounce [animation-delay:-0.3s]"></span>
                          <span className="w-1.5 h-1.5 bg-brand-500 rounded-full animate-bounce [animation-delay:-0.15s]"></span>
                          <span className="w-1.5 h-1.5 bg-brand-500 rounded-full animate-bounce"></span>
                        </div>
                        <span className="text-theme-xs text-gray-400 font-medium ml-1">
                          AIV Nexus đang xử lý dữ liệu...
                        </span>
                      </div>
                      <div className="space-y-2 border-l border-brand-100 pl-4 ml-1 dark:border-brand-500/20">
                        {typingSteps.map((step, idx) => {
                          const isDone = idx < typingStep;
                          if (idx > typingStep) return null;
                          return (
                            <div key={idx} className="flex items-center gap-2 text-theme-xs">
                              {isDone ? (
                                <img
                                  src="/nexus icon pixel.svg"
                                  className="w-3.5 h-3.5 object-contain"
                                  alt=""
                                />
                              ) : (
                                <div className="w-3.5 h-3.5 rounded-full border-2 border-brand-500 border-t-transparent animate-spin" />
                              )}
                              <span
                                className={
                                  isDone
                                    ? "text-gray-400 dark:text-gray-500"
                                    : "text-brand-500 font-semibold animate-pulse"
                                }
                              >
                                {step}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Extraction AI Result */}
                  {msg.extraction && (
                    <div className="space-y-4 w-full">
                      {/* Steps List — thu 1 dòng (D4 18/07 tối: bớt nhiễu lặp mỗi tin), bấm mở chi tiết */}
                      {msg.steps && (
                        <details className="pb-3 border-b border-gray-100 dark:border-gray-800/80">
                          <summary className="cursor-pointer select-none text-theme-xs font-medium text-gray-400 dark:text-gray-500 hover:text-brand-500">
                            ✓ Đã xử lý qua {msg.steps.length} bước — xem chi tiết
                          </summary>
                          <ul className="mt-2 grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-1.5 pl-1">
                            {msg.steps.map((step, idx) => (
                              <li
                                key={idx}
                                className="flex items-center gap-2 text-theme-xs text-gray-400 dark:text-gray-500"
                              >
                                <img
                                  src="/nexus icon pixel.svg"
                                  className="w-3.5 h-3.5 shrink-0 opacity-60 object-contain"
                                  alt=""
                                />
                                <span className="truncate">{step}</span>
                              </li>
                            ))}
                          </ul>
                        </details>
                      )}

                      {/* Header Badges */}
                      {/* Header Status Banner */}
                      <div className="flex flex-wrap items-center gap-2 border-t border-gray-100/60 pt-3 dark:border-gray-800/80">
                        {msg.committed ? (
                          <Badge color={RECORD_BADGE.committed.tone} size="sm">
                            {RECORD_BADGE.committed.label}
                          </Badge>
                        ) : (
                          <Badge color={RECORD_BADGE.needs_clarify.tone} size="sm">
                            {RECORD_BADGE.needs_clarify.label}
                          </Badge>
                        )}
                        {/* Nội dung chính = 14px cơ bản; "đã xử lý tự động" là meta → xám nhỏ */}
                        <span className="text-theme-sm text-gray-700 dark:text-gray-300">
                          {msg.extraction.summary}
                        </span>
                        <span className="text-theme-xs text-gray-400 dark:text-gray-500">
                          · Đã xử lý tự động
                        </span>
                      </div>

                      {/* Extracted Details Flat Checklist */}
                      <div className="space-y-6 mt-4">
                        {msg.extraction.completed_items.length > 0 && (
                          <div className="space-y-3">
                            <h4 className="flex items-center gap-2 text-theme-xs font-semibold uppercase tracking-wider text-gray-400 dark:text-gray-500">
                              <span className="h-2 w-2 shrink-0 rounded-full bg-success-500" />
                              <span>{EXTRACTION_GROUPS.completed}</span>
                            </h4>
                            <div className="space-y-2 pl-5.5">
                              {msg.extraction.completed_items.map((c, i) => (
                                <div key={i} className="space-y-1">
                                  <p className="text-theme-sm font-medium text-gray-800 dark:text-white/90 leading-relaxed">
                                    {c.title}
                                  </p>
                                  {c.source_quote && c.source_quote.trim().toLowerCase() !== c.title.trim().toLowerCase() && (
                                    <p className="text-theme-xs italic text-gray-400 dark:text-gray-500">
                                      Nguồn: “{c.source_quote}”
                                    </p>
                                  )}
                                </div>
                              ))}
                            </div>
                          </div>
                        )}

                        {msg.extraction.tasks.length > 0 && (
                          <div className="space-y-3">
                            <h4 className="flex items-center gap-2 text-theme-xs font-semibold uppercase tracking-wider text-gray-400 dark:text-gray-500">
                              <span className="h-2 w-2 shrink-0 rounded-full bg-brand-500" />
                              <span>{EXTRACTION_GROUPS.tasks}</span>
                            </h4>
                            <div className="space-y-3 pl-5.5">
                              {msg.extraction.tasks.map((t) => (
                                <div
                                  key={t.id}
                                  className="group relative flex items-start justify-between gap-4 border-l border-gray-100 dark:border-gray-800 pl-3 py-1"
                                >
                                  {editTask?.id === t.id ? (
                                    /* P0.5 — form sửa inline: title/owner/deadline (PATCH hậu kiểm) */
                                    <div className="min-w-0 flex-1 space-y-2">
                                      <input
                                        value={editTask.title}
                                        onChange={(e) => setEditTask({ ...editTask, title: e.target.value })}
                                        placeholder="Tên việc"
                                        className="w-full rounded-lg border border-gray-200 bg-white px-2.5 py-1.5 text-theme-sm text-gray-800 outline-hidden focus:border-brand-500 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90"
                                      />
                                      <div className="flex flex-wrap gap-2">
                                        <input
                                          value={editTask.owner}
                                          onChange={(e) => setEditTask({ ...editTask, owner: e.target.value })}
                                          placeholder="Phụ trách"
                                          className="w-36 rounded-lg border border-gray-200 bg-white px-2.5 py-1.5 text-theme-xs text-gray-800 outline-hidden focus:border-brand-500 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90"
                                        />
                                        <input
                                          value={editTask.deadline}
                                          onChange={(e) => setEditTask({ ...editTask, deadline: e.target.value })}
                                          placeholder="Hạn (vd: thứ Năm)"
                                          className="w-36 rounded-lg border border-gray-200 bg-white px-2.5 py-1.5 text-theme-xs text-gray-800 outline-hidden focus:border-brand-500 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90"
                                        />
                                        <Button size="sm" onClick={() => void saveEditTask()} loading={editBusy} disabled={!editTask.title.trim()}>
                                          Lưu
                                        </Button>
                                        <Button size="sm" variant="outline" onClick={() => { setEditTask(null); setEditError(null); }}>
                                          Thôi
                                        </Button>
                                      </div>
                                      {editError && (
                                        <p className="text-theme-xs text-error-500">{editError}</p>
                                      )}
                                    </div>
                                  ) : (
                                  <div className="space-y-1.5 min-w-0 flex-1">
                                    <div className="flex flex-wrap items-center gap-1.5">
                                      <Badge color="primary" variant="light" size="sm">
                                        {TASK_STATUS_LABEL[t.status]}
                                      </Badge>
                                      {t.owner && (
                                        <Badge color="light" size="sm">
                                          {t.owner}
                                        </Badge>
                                      )}
                                      {t.deadline_text && (
                                        <span className="text-theme-xs text-gray-400 font-medium">
                                          hạn: {t.deadline_text}
                                        </span>
                                      )}
                                      {(msg.reusedTasks ?? []).some((r) => r.id === t.id) && (
                                        /* Guard chống trùng: việc này ĐÃ CÓ trong kho — tái dùng, không tạo mới */
                                        <Link
                                          href={`/repository?focus=tasks:${t.id}`}
                                          title="Việc trùng bản ghi đã có — hệ thống tái dùng, bấm mở chi tiết"
                                          className="rounded-full border border-warning-300 bg-warning-50 px-2 py-0.5 text-theme-xs font-semibold text-warning-600 hover:border-warning-500 dark:border-warning-500/30 dark:bg-warning-500/10 dark:text-warning-400"
                                        >
                                          Đã có trong kho ↗
                                        </Link>
                                      )}
                                    </div>
                                    <p className="text-theme-sm font-medium text-gray-800 dark:text-white/90 leading-relaxed">
                                      {t.title}
                                    </p>
                                    {t.source_quote && t.source_quote.trim().toLowerCase() !== t.title.trim().toLowerCase() && (
                                      <p className="text-theme-xs italic text-gray-400 dark:text-gray-500">
                                        Nguồn: “{t.source_quote}”
                                      </p>
                                    )}
                                    {/* Chiều NGƯỢC 18/07 tối (luồng demo Lead): việc vừa nhắn đã bị
                                        blocker ĐANG MỞ trong kho chặn — bấm mở chi tiết ở Kho dữ liệu */}
                                    {/* Full nội dung dạng hyperlink, dài thì xuống hàng (không cắt gọn) */}
                                    {(msg.links ?? []).filter((l) => l.task_id === t.id && l.blocker_title).length > 0 && (
                                      <p className="pt-1 text-theme-xs leading-relaxed text-gray-500 dark:text-gray-400">
                                        Bị chặn bởi:{" "}
                                        {(msg.links ?? [])
                                          .filter((l) => l.task_id === t.id && l.blocker_title)
                                          .map((l, i) => (
                                            <span key={`${l.blocker_id}-${l.affected_item}`}>
                                              {i > 0 && <span className="text-gray-300 dark:text-gray-600"> · </span>}
                                              <Link
                                                href={`/repository?focus=blockers:${l.blocker_id}`}
                                                title="Bấm mở chi tiết trong Kho dữ liệu"
                                                className="font-medium text-brand-600 hover:underline dark:text-brand-400"
                                              >
                                                {l.blocker_title}
                                                {l.blocker_owner ? ` · do ${l.blocker_owner}` : ""}
                                              </Link>
                                            </span>
                                          ))}
                                      </p>
                                    )}
                                  </div>
                                  )}
                                  {editTask?.id !== t.id && (
                                  <span className="flex items-center gap-0.5 self-start">
                                  <button
                                    type="button"
                                    onClick={() => { setEditError(null); setEditTask({ msgId: msg.id, id: t.id, title: t.title, owner: t.owner ?? "", deadline: t.deadline_text ?? "" }); }}
                                    title="Sửa (hậu kiểm)"
                                    className="text-theme-xs text-gray-400 hover:text-brand-500 transition-colors p-1"
                                  >
                                    ✎
                                  </button>
                                  {!(msg.reusedTasks ?? []).some((r) => r.id === t.id) && (
                                  /* Task tái dùng: ẩn ✕ — gỡ ở đây là xóa bản ghi GỐC trong kho */
                                  <button
                                    type="button"
                                    onClick={() => remove(msg.id, "tasks", t.id)}
                                    title="Gỡ khỏi bộ nhớ"
                                    className="text-theme-xs text-gray-400 hover:text-error-500 transition-colors p-1"
                                  >
                                    ✕
                                  </button>
                                  )}
                                  </span>
                                  )}
                                </div>
                              ))}
                            </div>
                          </div>
                        )}

                        {msg.extraction.blockers.length > 0 && (
                          <div className="space-y-3">
                            <h4 className="flex items-center gap-2 text-theme-xs font-semibold uppercase tracking-wider text-gray-400 dark:text-gray-500">
                              <span className="h-2 w-2 shrink-0 rounded-full bg-error-500" />
                              <span>{EXTRACTION_GROUPS.blockers}</span>
                            </h4>
                            <div className="space-y-3 pl-5.5">
                              {msg.extraction.blockers.map((b) => {
                                const isReused = (msg.reused ?? []).some((r) => r.id === b.id);
                                const bLinks = (msg.links ?? []).filter((l) => l.blocker_id === b.id);
                                const blockedCount = Math.max(0, ...bLinks.map((l) => l.blocked_task_count ?? 0));
                                return (
                                <div
                                  key={b.id}
                                  className="group relative flex items-start justify-between gap-4 border-l border-error-100 dark:border-error-950 pl-3 py-1 bg-error-25/10 dark:bg-error-500/5 rounded-r-xl pr-2"
                                >
                                  {editBlocker?.id === b.id ? (
                                    /* Bổ sung thông tin thiếu: tên / bên giữ điều kiện / hạn (PATCH hậu kiểm) */
                                    <div className="min-w-0 flex-1 space-y-2">
                                      <input
                                        value={editBlocker.title}
                                        onChange={(e) => setEditBlocker({ ...editBlocker, title: e.target.value })}
                                        placeholder="Tên vướng mắc"
                                        className="w-full rounded-lg border border-gray-200 bg-white px-2.5 py-1.5 text-theme-sm text-gray-800 outline-hidden focus:border-brand-500 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90"
                                      />
                                      <div className="flex flex-wrap gap-2">
                                        <input
                                          value={editBlocker.owner}
                                          onChange={(e) => setEditBlocker({ ...editBlocker, owner: e.target.value })}
                                          placeholder="Bên giữ điều kiện (ai/team)"
                                          className="w-48 rounded-lg border border-gray-200 bg-white px-2.5 py-1.5 text-theme-xs text-gray-800 outline-hidden focus:border-brand-500 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90"
                                        />
                                        <input
                                          value={editBlocker.deadline}
                                          onChange={(e) => setEditBlocker({ ...editBlocker, deadline: e.target.value })}
                                          placeholder="Hạn (vd: thứ Năm)"
                                          className="w-36 rounded-lg border border-gray-200 bg-white px-2.5 py-1.5 text-theme-xs text-gray-800 outline-hidden focus:border-brand-500 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90"
                                        />
                                        <Button size="sm" onClick={() => void saveEditBlocker()} loading={editBusy} disabled={!editBlocker.title.trim()}>
                                          Bổ sung & xác nhận
                                        </Button>
                                        <Button size="sm" variant="outline" onClick={() => { setEditBlocker(null); setEditError(null); }}>
                                          Thôi
                                        </Button>
                                      </div>
                                      {editError && (
                                        <p className="text-theme-xs text-error-500">{editError}</p>
                                      )}
                                    </div>
                                  ) : (
                                  <div className="space-y-1.5 min-w-0 flex-1">
                                    <div className="flex flex-wrap items-center gap-1.5">
                                      <Badge color="light" size="sm">
                                        {BLOCKER_TYPE_LABEL[b.type]}
                                      </Badge>
                                      {b.dependency_owner_or_team && (
                                        <Badge color="light" size="sm">
                                          {b.dependency_owner_or_team}
                                        </Badge>
                                      )}
                                      {isReused && (
                                        /* Dedupe-trùng: vướng mắc này ĐÃ CÓ trong kho — bấm mở chi tiết */
                                        <Link
                                          href={`/repository?focus=blockers:${b.id}`}
                                          title="Vướng mắc trùng bản ghi đã có — bấm mở chi tiết trong Kho dữ liệu"
                                          className="rounded-full border border-gray-200 bg-gray-50 px-2 py-0.5 text-theme-xs text-gray-500 hover:border-brand-400 hover:text-brand-600 dark:border-gray-700 dark:bg-white/[0.04] dark:text-gray-400"
                                        >
                                          Đã có trong kho ↗
                                        </Link>
                                      )}
                                    </div>
                                    <p className="text-theme-sm font-medium text-gray-800 dark:text-white/90 leading-relaxed">
                                      {b.title}
                                    </p>
                                    {b.affected_work && (
                                      <div className="text-theme-xs text-gray-500 dark:text-gray-400">
                                        <span className="font-medium text-gray-500 dark:text-gray-400">Ảnh hưởng: </span>
                                        {b.affected_work.split(";").map((w: string) => w.trim()).filter(Boolean).join(" · ")}
                                      </div>
                                    )}
                                    {b.source_quote && b.source_quote.trim().toLowerCase() !== b.title.trim().toLowerCase() && (
                                      <p className="text-theme-xs italic text-gray-400 dark:text-gray-500">
                                        Nguồn: “{b.source_quote}”
                                      </p>
                                    )}
                                    {/* IA 18/07: THAM CHIẾU task đã khớp trong kho (blocker_task_links thật)
                                        — luồng Lead: AI tìm đầu việc → reference chính xác, bấm MỞ CHI TIẾT */}
                                    {bLinks.length > 0 && (
                                      /* UX ẩn-không-xoá: gom danh sách task khớp vào 1 dòng bấm-mở;
                                         bỏ % thô khỏi chip (đưa vào tooltip), chip xám để bớt màu. */
                                      <details className="pt-0.5">
                                        <summary className="inline-flex cursor-pointer select-none items-center gap-1.5 text-theme-xs text-gray-400 hover:text-brand-500 dark:text-gray-500">
                                          <span className="text-[10px]">▶</span>
                                          {bLinks.length} việc liên quan trong kho
                                        </summary>
                                        <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                                          {bLinks.map((l) => (
                                            <Link
                                              key={`${l.task_id}-${l.affected_item}`}
                                              href={`/repository?focus=tasks:${l.task_id}`}
                                              title={`Khớp việc bị chặn: ${l.affected_item} (độ khớp ${Math.round(l.similarity * 100)}%) — bấm mở chi tiết`}
                                              className="rounded-full border border-gray-200 bg-gray-50 px-2 py-0.5 text-theme-xs text-gray-600 transition-colors hover:border-brand-400 hover:text-brand-600 dark:border-gray-700 dark:bg-white/[0.04] dark:text-gray-300"
                                            >
                                              {l.task_title}
                                            </Link>
                                          ))}
                                        </div>
                                      </details>
                                    )}
                                    {blockedCount >= 2 && (
                                      /* Đếm TOÀN bảng (backend) — không chỉ tin nhắn này. Mức độ THẬT
                                         vẫn do bộ luật ở Quản lý công việc; đây là cảnh báo sớm. */
                                      <p className="flex items-center gap-1.5 text-theme-xs text-gray-600 dark:text-gray-400">
                                        <span className="text-warning-500" aria-hidden="true">⚠</span>
                                        Đang ảnh hưởng <span className="font-semibold tabular-nums text-gray-800 dark:text-white/90">{blockedCount}</span> việc — ưu tiên xử lý.
                                      </p>
                                    )}
                                  </div>
                                  )}
                                  {editBlocker?.id !== b.id && (
                                  <span className="flex items-center gap-0.5 self-start">
                                  <button
                                    type="button"
                                    onClick={() => { setEditError(null); setEditBlocker({ msgId: msg.id, id: b.id, title: b.title, owner: b.dependency_owner_or_team ?? "", deadline: b.deadline_text ?? "" }); }}
                                    title="Bổ sung thông tin (hậu kiểm)"
                                    className="text-theme-xs text-gray-400 hover:text-brand-500 transition-colors p-1"
                                  >
                                    ✎
                                  </button>
                                  {!isReused && (
                                  /* Blocker trùng bản ghi CŨ trong kho: ẩn nút gỡ — gỡ ở đây là xóa
                                     blocker gốc (mất data thật), muốn gỡ thì vào Kho dữ liệu hậu kiểm */
                                  <button
                                    type="button"
                                    onClick={() => remove(msg.id, "blockers", b.id)}
                                    title="Gỡ khỏi bộ nhớ"
                                    className="text-theme-xs text-gray-400 hover:text-error-500 transition-colors p-1"
                                  >
                                    ✕
                                  </button>
                                  )}
                                  </span>
                                  )}
                                </div>
                                );
                              })}
                            </div>
                          </div>
                        )}

                        {msg.extraction.decisions.length > 0 && (
                          <div className="space-y-3">
                            <h4 className="flex items-center gap-2 text-theme-xs font-semibold uppercase tracking-wider text-gray-400 dark:text-gray-500">
                              <span className="h-2 w-2 shrink-0 rounded-full bg-warning-500" />
                              <span>{EXTRACTION_GROUPS.decisions}</span>
                            </h4>
                            <div className="space-y-3 pl-5.5">
                              {msg.extraction.decisions.map((d) => (
                                <div
                                  key={d.id}
                                  className="group relative flex items-start justify-between gap-4 border-l border-amber-100 dark:border-amber-950 pl-3 py-1 bg-amber-25/10 dark:bg-amber-500/5 rounded-r-xl pr-2"
                                >
                                  <div className="space-y-1.5 min-w-0 flex-1">
                                    <div className="flex flex-wrap items-center gap-1.5">
                                      <p className="text-theme-sm font-medium text-gray-800 dark:text-white/90 leading-relaxed">
                                        {d.title}
                                      </p>
                                      {(msg.reusedDecisions ?? []).some((r) => r.id === d.id) && (
                                        /* Guard chống trùng: quyết định ĐÃ CÓ trong kho — tái dùng */
                                        <Link
                                          href={`/repository?focus=decisions:${d.id}`}
                                          title="Quyết định trùng bản ghi đã có — hệ thống tái dùng, bấm mở chi tiết"
                                          className="rounded-full border border-warning-300 bg-warning-50 px-2 py-0.5 text-theme-xs font-semibold text-warning-600 hover:border-warning-500 dark:border-warning-500/30 dark:bg-warning-500/10 dark:text-warning-400"
                                        >
                                          Đã có trong kho ↗
                                        </Link>
                                      )}
                                    </div>
                                    {d.rationale && (
                                      <p className="text-theme-xs text-gray-500 dark:text-gray-400">
                                        Lý do: {d.rationale}
                                      </p>
                                    )}
                                    {d.source_quote && d.source_quote.trim().toLowerCase() !== d.title.trim().toLowerCase() && (
                                      <p className="text-theme-xs italic text-gray-400 dark:text-gray-500">
                                        Nguồn: “{d.source_quote}”
                                      </p>
                                    )}
                                  </div>
                                  {!(msg.reusedDecisions ?? []).some((r) => r.id === d.id) && (
                                  <button
                                    type="button"
                                    onClick={() => remove(msg.id, "decisions", d.id)}
                                    title="Gỡ khỏi bộ nhớ"
                                    className="text-theme-xs text-gray-400 hover:text-error-500 transition-colors self-start p-1"
                                  >
                                    ✕
                                  </button>
                                  )}
                                </div>
                              ))}
                            </div>
                          </div>
                        )}

                        {msg.extraction.missing_information.length > 0 && (
                          <div className="space-y-3">
                            <h4 className="flex items-center gap-2 text-theme-xs font-semibold uppercase tracking-wider text-gray-400 dark:text-gray-500">
                              <span className="h-2 w-2 shrink-0 rounded-full bg-warning-500" />
                              <span>{EXTRACTION_GROUPS.missing}</span>
                            </h4>
                            <div className="space-y-3 pl-5.5">
                              {msg.extraction.missing_information.map((m, i) => (
                                <div
                                  key={i}
                                  className="rounded-r-xl border-l border-warning-100 bg-warning-25/10 py-1 pl-3 pr-2 dark:border-warning-950 dark:bg-warning-500/5"
                                >
                                  <p className="text-theme-sm text-gray-600 dark:text-gray-400 leading-relaxed">
                                    {m}
                                  </p>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>

                      {/* Lead 18/07 tối: demo phải THẤY RÕ hệ thống đã lưu GÌ — liệt kê từng
                          bản ghi vừa vào kho, mỗi cái là link mở đúng bản ghi (?focus=),
                          kèm link tài liệu nguồn. Minh bạch = điểm trust khi demo. */}
                      {msg.committed && (
                        <div className="mt-3 rounded-xl border border-success-500/30 bg-success-50/60 px-3.5 py-3 dark:border-success-500/25 dark:bg-success-500/10">
                          <p className="text-theme-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">
                            💾 Đã lưu vào Kho dữ liệu
                            {(() => {
                              const n =
                                (msg.recordIds?.tasks.length ?? 0) +
                                (msg.recordIds?.blockers.length ?? 0) +
                                (msg.recordIds?.decisions.length ?? 0);
                              return ` — ${n} bản ghi`;
                            })()}
                          </p>
                          <div className="mt-2 flex flex-wrap items-center gap-1.5">
                            {msg.extraction.tasks.map((t) => (
                              <Link
                                key={`sv-${t.id}`}
                                href={`/repository?focus=tasks:${t.id}`}
                                title={`Việc cần làm: ${t.title} — bấm mở bản ghi trong Kho`}
                                className="inline-flex max-w-[240px] items-center gap-1.5 rounded-full border border-gray-200 bg-white px-2.5 py-1 text-theme-xs font-medium text-gray-600 hover:border-brand-400 hover:text-brand-600 dark:border-gray-700 dark:bg-transparent dark:text-gray-300"
                              >
                                <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-brand-500" />
                                <span className="truncate">{t.title}</span>
                                <span className="shrink-0 text-gray-400">↗</span>
                              </Link>
                            ))}
                            {msg.extraction.blockers.map((b) => (
                              <Link
                                key={`sv-${b.id}`}
                                href={`/repository?focus=blockers:${b.id}`}
                                title={`Vướng mắc: ${b.title} — bấm mở bản ghi trong Kho`}
                                className="inline-flex max-w-[240px] items-center gap-1.5 rounded-full border border-gray-200 bg-white px-2.5 py-1 text-theme-xs font-medium text-gray-600 hover:border-brand-400 hover:text-brand-600 dark:border-gray-700 dark:bg-transparent dark:text-gray-300"
                              >
                                <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-error-500" />
                                <span className="truncate">{b.title}</span>
                                <span className="shrink-0 text-gray-400">↗</span>
                              </Link>
                            ))}
                            {msg.extraction.decisions.map((d) => (
                              <Link
                                key={`sv-${d.id}`}
                                href={`/repository?focus=decisions:${d.id}`}
                                title={`Quyết định: ${d.title} — bấm mở bản ghi trong Kho`}
                                className="inline-flex max-w-[240px] items-center gap-1.5 rounded-full border border-gray-200 bg-white px-2.5 py-1 text-theme-xs font-medium text-gray-600 hover:border-brand-400 hover:text-brand-600 dark:border-gray-700 dark:bg-transparent dark:text-gray-300"
                              >
                                <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-warning-500" />
                                <span className="truncate">{d.title}</span>
                                <span className="shrink-0 text-gray-400">↗</span>
                              </Link>
                            ))}
                            {msg.sourceId && (
                              <Link
                                href={`/repository?focus=documents:${msg.sourceId}`}
                                title="Tài liệu nguồn (nguyên văn tin nhắn/biên bản) đã lưu bất biến"
                                className="inline-flex items-center gap-1.5 rounded-full border border-gray-200 bg-white px-2.5 py-1 text-theme-xs font-medium text-gray-600 hover:border-brand-400 hover:text-brand-600 dark:border-gray-700 dark:bg-transparent dark:text-gray-300"
                              >
                                <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-gray-400" />
                                <span>Nguồn đã lưu</span>
                                <span className="shrink-0 text-gray-400">↗</span>
                              </Link>
                            )}
                          </div>
                          {/* CTA thay vì hyperlink — 2 nút đi tiếp rõ ràng, bấm được hẳn */}
                          <div className="mt-3 flex flex-wrap gap-2">
                            <Link
                              href="/pulse"
                              className="inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-theme-xs font-medium text-gray-700 ring-1 ring-inset ring-gray-300 transition hover:bg-gray-50 hover:text-brand-600 dark:text-gray-300 dark:ring-gray-700 dark:hover:bg-white/[0.03] dark:hover:text-brand-300"
                            >
                              Theo dõi rủi ro
                              <span className="text-gray-400" aria-hidden="true">→</span>
                            </Link>
                            <Link
                              href="/memory"
                              className="inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-theme-xs font-medium text-gray-700 ring-1 ring-inset ring-gray-300 transition hover:bg-gray-50 hover:text-brand-600 dark:text-gray-300 dark:ring-gray-700 dark:hover:bg-white/[0.03] dark:hover:text-brand-300"
                            >
                              Tra cứu lại
                              <span className="text-gray-400" aria-hidden="true">→</span>
                            </Link>
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Suggestion pills (only visible when text input is empty and not busy) */}
        {content.trim() === "" && !busy && (
          <div className="px-6 py-3 border-t border-gray-100 dark:border-gray-800 flex flex-wrap items-center gap-2 bg-gray-50/20 dark:bg-white/[0.005]">
            <span className="text-theme-xs text-gray-400 select-none">Mẫu thử:</span>
            <button
              type="button"
              onClick={() => setContent(SAMPLE)}
              className="px-3 py-1 rounded-full border border-brand-100 hover:border-brand-500 text-theme-xs text-brand-600 dark:text-brand-400 bg-brand-50/25 hover:bg-brand-50/50 dark:border-brand-500/10 dark:hover:border-brand-500 dark:bg-brand-500/5 transition cursor-pointer"
            >
              Cập nhật poster hoàn thiện
            </button>
            {/* UI-UPGRADE B4: 2 mẫu DÀI (đủ task+blocker+decision) — wording.ts, Phượng rà */}
            {INBOX_TEMPLATES.map((t) => (
              <button
                key={t.label}
                type="button"
                onClick={() => setContent(t.text)}
                className="px-3 py-1 rounded-full border border-brand-100 hover:border-brand-500 text-theme-xs text-brand-600 dark:text-brand-400 bg-brand-50/25 hover:bg-brand-50/50 dark:border-brand-500/10 dark:hover:border-brand-500 dark:bg-brand-500/5 transition cursor-pointer"
              >
                {t.label}
              </button>
            ))}
          </div>
        )}

        {/* Chat Input Area — mô phỏng khung chat Zalo: nhập → phân loại → xử lý.
            Phase này CHỈ có chat + upload file; connector tự động là roadmap. */}
        <div className="px-6 py-4 bg-gray-50/50 dark:bg-white/[0.01] rounded-b-2xl border-t border-gray-100 dark:border-gray-800">
          <div className="flex items-end gap-3 w-full border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 rounded-2xl focus-within:border-brand-300 focus-within:ring-3 focus-within:ring-brand-500/10 transition-all px-4 py-3">
            {/* Upload biên bản họp — đọc file cục bộ, đổ vào ô nhập */}
            <input
              ref={fileRef}
              type="file"
              accept=".txt,.md"
              className="hidden"
              onChange={(e) => {
                readNoteFile(e.target.files?.[0]);
                e.target.value = "";
              }}
            />
            <button
              type="button"
              disabled={busy}
              onClick={() => fileRef.current?.click()}
              title="Tải biên bản họp (.txt/.md) — đọc file cục bộ"
              className="shrink-0 flex items-center justify-center w-10 h-10 rounded-xl text-gray-400 hover:text-brand-500 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors disabled:opacity-50 cursor-pointer"
            >
              <svg className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M15.172 7l-6.586 6.586a2 2 0 102.828 2.828l6.414-6.586a4 4 0 00-5.656-5.656l-6.415 6.585a6 6 0 108.486 8.486L20.5 13" />
              </svg>
            </button>
            <textarea
              ref={textareaRef}
              rows={1}
              disabled={busy}
              placeholder="Dán cập nhật tiến độ, volunteer tin nhắn hoặc biên bản họp tại đây... (Nhấn Enter để gửi)"
              value={content}
              onChange={(e) => setContent(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  extract();
                }
              }}
              className="flex-grow bg-transparent border-0 outline-hidden focus:outline-hidden focus:ring-0 text-theme-sm text-gray-900 dark:text-white py-2.5 resize-none leading-5 min-h-[44px] max-h-40 focus:ring-transparent focus:ring-offset-0 focus:border-transparent focus:outline-none custom-scrollbar overflow-y-auto"
              style={{ height: "auto" }}
            />
            <Button
              onClick={extract}
              loading={busy}
              disabled={!content.trim()}
              variant="primary"
              className="shrink-0 h-10 px-5 rounded-xl flex items-center justify-center font-semibold text-theme-sm shadow-sm cursor-pointer"
              startIcon={
                <svg
                  className="w-4 h-4"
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
              <span className="hidden sm:inline">{INBOX_CTA}</span>
            </Button>
          </div>
          {fileError && (
            <p className="mt-1 px-1 text-theme-xs text-error-500">{fileError}</p>
          )}
          {srcType === "meeting_note" && (
            <p className="mt-1 px-1 text-theme-xs text-brand-500">
              📎 Nội dung từ file — sẽ lưu dưới nguồn “Biên bản họp”.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
