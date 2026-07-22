"use client";

import { useState } from "react";
import type { RiskCard, RiskLevel } from "@/lib/api";
import {
  AI_EXPLAIN_LABEL,
  IMPACT_LABEL,
  NEXT_ACTION_LABEL,
  RISK_LABEL,
  RISK_TONE,
  RISK_TYPE_LABEL,
  RISK_TYPE_PRIORITY,
  RULE_REASON,
  WATCH_ACTION_CTA,
  WATCH_WHY,
} from "@/lib/wording";
import { Card, CardBody, CardFooter, CardMeta } from "@/components/ui/card/Card";
import { Modal } from "@/components/ui/modal";
import Badge from "@/components/ui/badge/Badge";
import Button from "@/components/ui/button/Button";
import { CalenderIcon } from "@/icons";

/* Card NỀN TRẮNG (bỏ dải màu phủ cũ) — mức độ dồn hết vào badge solid góc phải
   để tương phản rõ, chữ luôn đọc tốt trên nền trắng. `dot` dùng cho bullet danh
   sách "vì sao" và giữ tín hiệu màu nhỏ. */
const LEVEL: Record<RiskLevel, { band: string; dot: string }> = {
  high: { band: "", dot: "bg-error-500" },
  at_risk: { band: "", dot: "bg-warning-500" },
  watch: { band: "", dot: "bg-gray-400" },
};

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

/* Icon người phụ trách */
function OwnerIcon() {
  return (
    <svg className="h-4 w-4" viewBox="0 0 20 20" fill="none">
      <circle cx="10" cy="6.5" r="3" stroke="currentColor" strokeWidth="1.4" />
      <path
        d="M4.5 16c.8-2.6 3-4 5.5-4s4.7 1.4 5.5 4"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
    </svg>
  );
}

/* Icon vì sao (dấu hỏi trong vòng tròn) */
function WhyIcon() {
  return (
    <svg className="h-[18px] w-[18px]" viewBox="0 0 20 20" fill="none">
      <circle cx="10" cy="10" r="7" stroke="currentColor" strokeWidth="1.4" />
      <path d="M8.1 8a1.9 1.9 0 1 1 2.6 1.75c-.55.24-.85.6-.85 1.2v.3" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
      <circle cx="10" cy="13.8" r="0.75" fill="currentColor" />
    </svg>
  );
}

/**
 * Nút phụ dạng icon ở chân card. LUÔN hiện — không có dữ liệu thì disable (mờ,
 * báo lý do qua tooltip) chứ không ẩn, để hàng nhất quán. Đang mở → sáng tím.
 */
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
  /** true → nút MỞ hộp thoại (aria-haspopup); false → xổ nội dung tại chỗ. */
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

/** Nhãn nhóm nhỏ trong hộp thoại chi tiết. */
function DetailLabel({ children }: { children: string }) {
  return (
    <p className="mb-1.5 text-theme-xs font-semibold uppercase tracking-wide text-gray-400">
      {children}
    </p>
  );
}

/**
 * Một thẻ rủi ro (Card DS có chân). Header: tiêu đề + badge mức độ. Thân: cảnh
 * báo tiếng người + "vì sao" xổ tại chỗ + gợi ý. Chân: hai nút phụ dạng icon +
 * CTA tạo việc. Nền gradient theo mức để quét nhanh. "Xem bằng chứng" mở HỘP
 * THOẠI chi tiết (bằng chứng nguồn + vì sao + gợi ý).
 * Mã R01/R07 KHÔNG bao giờ hiện ra — chỉ dịch thành câu.
 */
export default function RiskRow({
  card,
  schedule,
  onFollowUp,
  chipTargets,
  blockedBy,
  blockedBadge,
  resolved,
  onJump,
}: {
  card: RiskCard;
  /** Khoảng ngày (dd/mm/yyyy) đã đặt khi tạo việc — hiện ở chân card. */
  schedule?: { start: string; end: string };
  onFollowUp: (c: RiskCard) => void;
  /** UI_Pluse.html: chip "Đang chặn" trỏ TASK THẬT — key = tên việc bị chặn (đã trim),
      value = card task tương ứng trên Pulse (bấm chip → nhảy tới card đó). */
  chipTargets?: Record<string, { id: string; owner: string | null }>;
  /** Chiều ngược (Lead): task card ghi "Bị chặn bởi <blocker> · do <ai>" + nhảy tới card blocker. */
  blockedBy?: { id: string; title: string; owner: string | null }[];
  /** Task view (Lead 19/07): task bị chặn CHỈ mang badge "Nghẽn" ở header (tooltip = tên
      blocker), KHÔNG hiện dải chips "Bị chặn bởi" — dạng điểm nghẽn chỉ ở blocker view. */
  blockedBadge?: boolean;
  /** Lead 19/07 trưa (chỉ card blocker): "đã giải quyết" — SUY DIỄN FE từ page (mọi việc
      bị chặn đều done; schema v2 không có blocker lifecycle). Card đổi badge + ẩn CTA. */
  resolved?: boolean;
  onJump?: (cardId: string) => void;
}) {
  const [evidenceOpen, setEvidenceOpen] = useState(false);
  const [showWhy, setShowWhy] = useState(false);
  const [aiOpen, setAiOpen] = useState(false);
  const [activeTooltip, setActiveTooltip] = useState<"impact" | "action" | null>(null);
  const [isAiModalOpen, setIsAiModalOpen] = useState(false);
  const level = LEVEL[card.level];
  const reasons = card.rules.map((r) => RULE_REASON[r]).filter(Boolean);
  // UI-UPGRADE A3c: nhãn LOẠI rủi ro từ rule ưu tiên nhất (mã R không lộ ra UI)
  // Loại bỏ R07 (Quá hạn) và R03 (Sát hạn) khỏi tiêu đề để thể hiện bằng màu sắc ở khung thời gian
  const typeRule = RISK_TYPE_PRIORITY.find(
    (r) => card.rules.includes(r) && r !== "R07" && r !== "R03"
  );
  const typeLabel = typeRule ? RISK_TYPE_LABEL[typeRule] : null;
  const isOverdue = card.rules.includes("R07");
  const isNearDue = card.rules.includes("R03");
  // UI-UPGRADE A3b: card "đầy đủ" (2 khối Tác động/Hành động + AI nhận định) cho mức
  // high hoặc card đã được AI explain (top-3); còn lại giữ compact để Pulse không dài.
  const full = card.level === "high" || !!card.ai_explanation;
  // Lead 19/07 trưa: card ĐIỂM NGHẼN không mang nhãn mức rủi ro của task (Nguy cấp/
  // Có rủi ro/Cần để ý là thang của TASK) — badge riêng: "Đang chặn N việc"/"Đã giải quyết".
  const isBlocker = card.item_kind === "blocker";
  const affectedCount = isBlocker
    ? (card.affected_work ?? "").split(";").map((w) => w.trim()).filter(Boolean).length
    : 0;

  return (
    <>
      <Card
        className={`transition-all duration-200 shadow-theme-sm hover:shadow-theme-md dark:!bg-gray-900/60 dark:!backdrop-blur-md aiv-card-sheen ${
          resolved ? "opacity-75" : ""
        }`}
        style={{
          background: resolved
            ? "linear-gradient(90deg, #FFF 0%, rgba(240, 253, 244, 0.75) 100%)"
            : blockedBadge && (blockedBy?.length ?? 0) > 0
              ? "linear-gradient(90deg, #FFF 0%, rgba(254, 242, 242, 0.75) 100%)"
              : "linear-gradient(90deg, #FFF 0%, rgba(243, 238, 255, 0.60) 100%)",
          backdropFilter: "blur(20px)",
        }}
      >
        {/* Header: tiêu đề (không truncate — để đọc đủ) + badge mức độ góc phải */}
        <div className="flex items-start justify-between gap-3 px-5 pt-5">
          <h3 className="text-base font-bold text-gray-900 dark:text-white leading-snug">
            {card.title}
          </h3>
          <div className="flex shrink-0 items-center gap-1.5">
            {blockedBadge && (blockedBy?.length ?? 0) > 0 && (
              <span title={`Bị chặn bởi: ${blockedBy!.map((b) => b.title).join("; ")}`}>
                <Badge variant="solid" color="error" size="sm">
                  Nghẽn
                </Badge>
              </span>
            )}
            {isBlocker ? (
              resolved ? (
                <span title="Suy ra từ trạng thái việc bị chặn: tất cả đã xong">
                  <Badge variant="solid" color="success" size="sm">
                    Đã giải quyết
                  </Badge>
                </span>
              ) : (
                <Badge variant="solid" color="error" size="sm">
                  {affectedCount > 0 ? `Đang chặn ${affectedCount} việc` : "Điểm nghẽn"}
                </Badge>
              )
            ) : (
              <>
                {typeLabel && (
                  <Badge variant="light" color={RISK_TONE[card.level]} size="sm">
                    {typeLabel}
                  </Badge>
                )}
                <Badge variant="solid" color={RISK_TONE[card.level]} size="sm">
                  {RISK_LABEL[card.level]}
                </Badge>
              </>
            )}
          </div>
        </div>

        <CardBody className="pt-2 pb-4 space-y-3">
          {/* Lead (UI_Pluse): TASK CARD phải nói rõ "bị chặn bởi blocker nào · do ai" — bấm nhảy tới card blocker.
              Task view (blockedBadge) đã nói bằng badge header → không lặp chips ở đây. */}
          {card.item_kind === "task" && !blockedBadge && (blockedBy?.length ?? 0) > 0 && (
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-theme-xs font-semibold uppercase tracking-wider text-error-500">
                Bị chặn bởi:
              </span>
              {blockedBy!.map((b) => (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => onJump?.(b.id)}
                  title="Nhảy tới card điểm nghẽn"
                  className="rounded-md border border-error-500/30 bg-error-50 px-2.5 py-1 text-theme-xs text-error-600 transition-colors hover:border-error-500 dark:bg-error-500/10 dark:text-error-400"
                >
                  {b.title}
                  {b.owner && <span className="opacity-70"> · do {b.owner}</span>}
                </button>
              ))}
            </div>
          )}
          {/* Status Icons with Tooltips / AI Insight Popup */}
          <div className="flex flex-wrap items-center gap-2.5 pt-1">
            {/* 1. Tác động (Impact) */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setActiveTooltip(activeTooltip === "impact" ? null : "impact")}
                className={`inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 text-theme-xs font-semibold transition-all cursor-pointer ${
                  activeTooltip === "impact"
                    ? "border-error-500 bg-error-50 text-error-700 dark:border-error-500/40 dark:bg-error-500/10 dark:text-error-400"
                    : "border-gray-200 bg-white text-gray-600 hover:bg-gray-50 dark:border-gray-800 dark:bg-gray-900/60 dark:text-gray-400 dark:hover:bg-white/5"
                }`}
              >
                {/* Impact Icon (Lightning Bolt) */}
                <svg className="h-4 w-4 shrink-0 text-gray-800 dark:text-gray-200" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="m3.75 13.5 10.5-11.25L12 10.5h8.25L9.75 21.75 12 13.5H3.75Z" />
                </svg>
                <span>Tác động</span>
              </button>
              {activeTooltip === "impact" && (
                <>
                  <div className="fixed inset-0 z-40" onClick={() => setActiveTooltip(null)} />
                  <div className="absolute left-0 z-50 mt-2 w-72 rounded-xl border border-error-500/20 bg-white p-3.5 shadow-theme-lg dark:border-error-500/30 dark:bg-gray-950">
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-error-500">{IMPACT_LABEL}</p>
                      <button onClick={() => setActiveTooltip(null)} className="text-gray-400 hover:text-gray-600 dark:hover:text-white cursor-pointer">
                        <svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round"><path d="M4 4l8 8M12 4l-8 8"/></svg>
                      </button>
                    </div>
                    <p className="mt-1.5 text-theme-xs leading-relaxed text-gray-700 dark:text-gray-300">
                      {card.alert}
                    </p>
                  </div>
                </>
              )}
            </div>

            {/* 2. Hành động khuyến nghị (Recommended Action) */}
            {card.suggested_action && (
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setActiveTooltip(activeTooltip === "action" ? null : "action")}
                  className={`inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 text-theme-xs font-semibold transition-all cursor-pointer ${
                    activeTooltip === "action"
                      ? "border-success-500 bg-success-50 text-success-700 dark:border-success-500/40 dark:bg-success-500/10 dark:text-success-400"
                      : "border-gray-200 bg-white text-gray-600 hover:bg-gray-50 dark:border-gray-800 dark:bg-gray-900/60 dark:text-gray-400 dark:hover:bg-white/5"
                  }`}
                >
                  {/* Action Icon (Clipboard) */}
                  <svg className="h-4 w-4 shrink-0 text-gray-800 dark:text-gray-200" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h3.75M9 15h3.75M9 18h3.75m3 .75H18a2.25 2.25 0 0 0 2.25-2.25V6.108c0-1.135-.845-2.098-1.976-2.192a48.424 48.424 0 0 0-1.123-.08m-5.801 0c-.065.21-.1.433-.1.664 0 .414.336.75.75.75h4.5a.75.75 0 0 0 .75-.75 2.25 2.25 0 0 0-.1-.664m-5.8 0A2.251 2.251 0 0 1 13.5 2.25H15a2.251 2.251 0 0 1 2.15 1.586m-5.8 0c-.376.023-.75.05-1.124.08C9.095 4.01 8.25 4.973 8.25 6.108V16.5A2.25 2.25 0 0 0 10.5 18.75h.75" />
                  </svg>
                  <span>Hành động khuyến nghị</span>
                </button>
                {activeTooltip === "action" && (
                  <>
                    <div className="fixed inset-0 z-40" onClick={() => setActiveTooltip(null)} />
                    <div className="absolute left-0 z-50 mt-2 w-72 rounded-xl border border-success-500/20 bg-white p-3.5 shadow-theme-lg dark:border-success-500/30 dark:bg-gray-950">
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-[10px] font-bold uppercase tracking-wider text-success-600 dark:text-success-400">{NEXT_ACTION_LABEL}</p>
                        <button onClick={() => setActiveTooltip(null)} className="text-gray-400 hover:text-gray-600 dark:hover:text-white cursor-pointer">
                          <svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round"><path d="M4 4l8 8M12 4l-8 8"/></svg>
                        </button>
                      </div>
                      <p className="mt-1.5 text-theme-xs leading-relaxed text-gray-700 dark:text-gray-300">
                        {card.suggested_action}
                      </p>
                    </div>
                  </>
                )}
              </div>
            )}

            {/* 3. AIV Nexus Nhận định (Popup/Modal) */}
            {card.ai_explanation && (
              <div>
                <button
                  type="button"
                  onClick={() => setIsAiModalOpen(true)}
                  className="inline-flex items-center gap-2 rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-theme-xs font-semibold text-gray-600 hover:border-brand-300 hover:bg-brand-50 hover:text-brand-600 transition-all dark:border-gray-800 dark:bg-gray-900/60 dark:text-gray-400 dark:hover:border-brand-500/50 dark:hover:bg-brand-500/10 dark:hover:text-brand-300 cursor-pointer"
                >
                  {/* Mascot image as icon */}
                  <div className="h-[18px] w-[18px] shrink-0 rounded overflow-hidden flex items-center justify-center border border-gray-150 dark:border-gray-800 bg-brand-50/50 dark:bg-brand-950/20">
                    <img
                      src="/images/user/ma_cost1.png"
                      className="w-full h-full object-cover"
                      alt="AIV Mascot"
                    />
                  </div>
                  <span>AIV Nexus nhận định</span>
                </button>
                <Modal
                  isOpen={isAiModalOpen}
                  onClose={() => setIsAiModalOpen(false)}
                  title="🤖 AIV Nexus Nhận định"
                  description="Phân tích và nhận định thông minh từ trợ lý AI"
                  className="sm:max-w-lg !max-w-lg"
                  footer={
                    <Button variant="outline" onClick={() => setIsAiModalOpen(false)}>
                      Đóng
                    </Button>
                  }
                >
                  <div className="rounded-xl border border-brand-500/20 bg-brand-50/30 p-4 dark:border-brand-500/30 dark:bg-brand-500/10">
                    <p className="text-theme-sm leading-relaxed text-gray-700 dark:text-gray-300 whitespace-pre-line">
                      {card.ai_explanation}
                    </p>
                  </div>
                </Modal>
              </div>
            )}
          </div>

          {/* UI_Pluse.html: chips "Đang chặn" trỏ TASK THẬT — có card task trên Pulse
              tì chip bấm được (nhảy tới card, kèm owner); không thì chip tĩnh. */}
          {card.item_kind === "blocker" && card.affected_work && (
            <div className="flex flex-wrap items-center gap-1.5 pt-1">
              <span className="text-theme-xs font-semibold uppercase tracking-wider text-gray-400">
                {resolved ? "Từng chặn:" : "Đang chặn:"}
              </span>
              {card.affected_work
                .split(";")
                .map((w) => w.trim())
                .filter(Boolean)
                .map((w) => {
                  const target = chipTargets?.[w];
                  return target ? (
                    <button
                      key={w}
                      type="button"
                      onClick={() => onJump?.(target.id)}
                      title="Nhảy tới card công việc này"
                      className="rounded-md border border-gray-200 bg-gray-50 px-2.5 py-1 text-theme-xs text-brand-600 transition-colors hover:border-brand-400 hover:bg-brand-50 dark:border-gray-700 dark:bg-white/[0.04] dark:text-brand-300 dark:hover:border-brand-500/50 cursor-pointer"
                    >
                      {w}
                      {target.owner && (
                        <span className="text-gray-400"> · {target.owner}</span>
                      )}
                    </button>
                  ) : (
                    <span
                      key={w}
                      className="rounded-md border border-gray-200 px-2.5 py-1 text-theme-xs text-gray-600 dark:border-gray-700 dark:text-gray-300"
                    >
                      {w}
                    </span>
                  );
                })}
            </div>
          )}

          {/* AI nhận định đã chuyển vào CỘT PHẢI của card full (UI_Pluse) — card compact
              không bao giờ có explain (full = high || explain) nên không mất nội dung. */}

          {/* UX (a)+(b): card mức "Cần để ý" dễ khiến người dùng tưởng hệ thống
              coi nhẹ việc quan trọng. (a) giải thích "vì sao mức này" bằng tiếng
              người; (b) riêng R05 (chưa rõ người/hạn) — card này vốn KHÔNG có nút
              nào — biến lý do thành HÀNH ĐỘNG 1 chạm (mở modal giao việc sẵn có).
              Thuần hiển thị: KHÔNG đụng luật R01–R07 hay dữ liệu. */}
          {card.level === "watch" && (
            <p className="text-theme-xs italic leading-relaxed text-gray-500 dark:text-gray-400">
              {card.rules.includes("R05") && !card.owner
                ? WATCH_WHY.R05
                : card.rules.includes("R04")
                  ? WATCH_WHY.R04
                  : WATCH_WHY.default}
            </p>
          )}

          {showWhy && reasons.length > 0 && (
            <ul className="mt-2.5 space-y-1">
              {reasons.map((reason, i) => (
                <li
                  key={i}
                  className="flex items-start gap-2 text-theme-xs text-gray-600 dark:text-gray-400"
                >
                  <span className={`mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full ${level.dot}`} />
                  {reason}
                </li>
              ))}
            </ul>
          )}
        </CardBody>

        {/* Chân: nút phụ (icon) bên trái · CTA tạo việc đẩy phải */}
        <CardFooter>
          <div className="flex items-center gap-2">
            <IconToggle
              icon={<EvidenceIcon />}
              label="Xem bằng chứng"
              open={evidenceOpen}
              disabled={!card.source_quote}
              hasPopup
              onClick={() => setEvidenceOpen(true)}
            />
            <IconToggle
              icon={<WhyIcon />}
              label="Vì sao?"
              open={showWhy}
              disabled={reasons.length === 0}
              onClick={() => setShowWhy((v) => !v)}
            />
          </div>

          {/* Fix 18/07: card tự nói AI PHỤ TRÁCH — thiếu là user tưởng task chưa gán
              (owner vốn nằm ở confirmed_items, card không mang). Chỉ card task có owner;
              blocker đã nói bên chịu trách nhiệm trong alert ("đang chờ …") — không lặp. */}
          {card.owner && (
            <CardMeta icon={<OwnerIcon />}>Phụ trách: {card.owner}</CardMeta>
          )}

          {/* Thời gian ở chân card: ưu tiên khoảng đã đặt (từ "Tạo việc cần làm") →
              HẠN THẬT của record (deadline_text — fix 18/07: có hạn 19/7 mà báo
              "Chưa lên lịch" là sai) → cuối cùng mới "Chưa lên lịch". */}
          <CardMeta
            icon={<CalenderIcon className="h-4 w-4" />}
            className={
              isOverdue
                ? "!text-error-600 font-semibold dark:!text-error-400"
                : isNearDue
                  ? "!text-warning-600 font-semibold dark:!text-warning-400"
                  : !schedule && !card.deadline_text
                    ? "text-gray-400 dark:text-gray-500"
                    : ""
            }
          >
            {schedule
              ? `${schedule.start} – ${schedule.end}`
              : card.deadline_text
                ? `Hạn: ${card.deadline_text}`
                : "Chưa lên lịch"}
          </CardMeta>
          {/* Lead 18/07: BỎ dòng "Cập nhật · ngày" khỏi card — đây không phải task-management,
              không cần metadata thời điểm cập nhật. Bằng chứng nguồn vẫn ở source_quote phía trên. */}

          {/* "Tạo việc cần làm" = follow-up của BLOCKER (giao ai đó xử lý cái chặn).
              TASK card ĐÃ CÓ người phụ trách → nút "Cập nhật việc" (mở cùng modal,
              đổi người/hạn — BE cập nhật chính task qua POST /actions + task_patch).
              [tú→nam] Vá lỗ hổng: TASK CHƯA có người → trước đây KHÔNG có nút (rơi
              vào lỗ hổng ở mức Có rủi ro). Giờ LUÔN có nút: "Giao người & hạn" →
              mở modal gán người + hạn (BE vẫn task_patch owner). ⚠ chữ mới chờ Phượng. */}
          {/* Blocker đã giải quyết (suy diễn) → không mời tạo thêm việc xử lý nữa. */}
          {!(isBlocker && resolved) && (
            <Button
              size="sm"
              /* Task chưa có người = "Giao việc" → variant secondary (gradient-secondary)
                 để khác 2 nút primary (Tạo việc cần làm / Cập nhật việc). */
              variant={card.item_kind === "task" && !card.owner ? "secondary" : "primary"}
              className="ml-auto"
              onClick={() => onFollowUp(card)}
            >
              {card.item_kind === "blocker"
                ? "Tạo việc cần làm"
                : card.owner
                  ? "Cập nhật việc"
                  : "Giao việc"}
            </Button>
          )}
        </CardFooter>
      </Card>

      {/* Hộp thoại chi tiết — mở từ "Xem bằng chứng" */}
      <Modal
        isOpen={evidenceOpen}
        onClose={() => setEvidenceOpen(false)}
        title={card.title}
        description={card.alert}
        className="max-w-lg"
        footer={
          <Button variant="outline" onClick={() => setEvidenceOpen(false)}>
            Đóng
          </Button>
        }
      >
        <div className="space-y-4">
          {/* Blocker không mang thang mức của task — modal cũng dùng badge riêng. */}
          <div>
            {isBlocker ? (
              <Badge color={resolved ? "success" : "error"} size="sm">
                {resolved
                  ? "Đã giải quyết"
                  : affectedCount > 0
                    ? `Đang chặn ${affectedCount} việc`
                    : "Điểm nghẽn"}
              </Badge>
            ) : (
              <Badge color={RISK_TONE[card.level]} size="sm">
                {RISK_LABEL[card.level]}
              </Badge>
            )}
          </div>

          {card.source_quote && (
            <div>
              <DetailLabel>Bằng chứng từ nguồn</DetailLabel>
              <blockquote className="border-l-2 border-gray-300 bg-gray-50 px-3 py-2 text-theme-xs italic text-gray-600 dark:border-gray-700 dark:bg-white/[0.03] dark:text-gray-400">
                “{card.source_quote}”
              </blockquote>
            </div>
          )}

          {reasons.length > 0 && (
            <div>
              <DetailLabel>Vì sao được đánh dấu</DetailLabel>
              <ul className="space-y-1.5">
                {reasons.map((reason, i) => (
                  <li
                     key={i}
                     className="flex items-start gap-2 text-theme-xs text-gray-600 dark:text-gray-400"
                  >
                    <span className={`mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full ${level.dot}`} />
                    {reason}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {card.suggested_action && (
            <div>
              <DetailLabel>Gợi ý xử lý</DetailLabel>
              <p className="text-theme-xs text-gray-600 dark:text-gray-400">
                {card.suggested_action}
              </p>
            </div>
          )}
        </div>
      </Modal>
    </>
  );
}
