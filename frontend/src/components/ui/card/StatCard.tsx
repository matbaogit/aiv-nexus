import type { ReactNode } from "react";
import Sparkline from "./Sparkline";

export type Sentiment = "positive" | "negative" | "neutral";

export interface StatDelta {
  /** Chữ hiển thị, vd "+23%". */
  value: string;
  /** Hướng mũi tên — chỉ nói số ĐANG LÊN hay ĐANG XUỐNG. */
  direction: "up" | "down";
  /**
   * Đây là tin tốt hay tin xấu — TÁCH KHỎI direction, cố ý.
   * "Blocked task +3" là mũi tên LÊN nhưng tin XẤU. Buộc màu theo hướng mũi
   * tên là dashboard nói dối: nó tô xanh cho một con số đang hỏng.
   */
  sentiment: Sentiment;
  /** Mốc so sánh, vd "so với tuần trước". Không có mốc thì % vô nghĩa. */
  note?: string;
}

export interface StatCardProps {
  label: string;
  /** Đơn vị/kỳ, hiện mờ sau label — vd "/ ngày". */
  sublabel?: string;
  value: ReactNode;
  delta?: StatDelta;
  /** Dãy số cho sparkline, cũ → mới. */
  trend?: number[];
  /** Màu của sparkline + giá trị. Mặc định theo brand. */
  tone?: "brand" | "success" | "warning" | "error";
  action?: ReactNode;
  className?: string;
}

const toneVar: Record<NonNullable<StatCardProps["tone"]>, string> = {
  brand: "var(--color-brand-500)",
  success: "var(--color-success-500)",
  warning: "var(--color-warning-500)",
  error: "var(--color-error-500)",
};

const sentimentClasses: Record<Sentiment, string> = {
  positive:
    "text-success-600 bg-success-50 dark:text-success-400 dark:bg-success-500/10",
  negative: "text-error-600 bg-error-50 dark:text-error-400 dark:bg-error-500/10",
  neutral: "text-gray-500 bg-gray-100 dark:text-gray-400 dark:bg-white/[0.06]",
};

function Arrow({ dir }: { dir: "up" | "down" }) {
  return (
    <svg
      width="12"
      height="12"
      viewBox="0 0 12 12"
      fill="none"
      aria-hidden="true"
      className={dir === "down" ? "rotate-180" : ""}
    >
      <path
        d="M6 10V2M6 2L2.5 5.5M6 2l3.5 3.5"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/**
 * Thẻ số liệu: một con số + xu hướng.
 *
 * Bố cục: label trên, số to bên trái, sparkline bên phải, delta dưới. Con số
 * là thứ đọc trước — sparkline chỉ là ngữ cảnh, nên nó nhỏ và nhạt hơn.
 */
export default function StatCard({
  label,
  sublabel,
  value,
  delta,
  trend,
  tone = "brand",
  action,
  className = "",
}: StatCardProps) {
  return (
    <div
      className={`rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-white/[0.03] ${className}`}
    >
      <div className="flex items-start justify-between gap-2">
        <p className="text-theme-sm font-medium text-gray-700 dark:text-gray-300">
          {label}
          {sublabel && (
            <span className="ml-1 font-normal text-gray-400">{sublabel}</span>
          )}
        </p>
        {action}
      </div>

      <div className="mt-3 flex items-end justify-between gap-3">
        <p className="text-title-sm font-bold leading-none text-gray-800 dark:text-white/90">
          {value}
        </p>
        {trend && trend.length > 1 && (
          <Sparkline data={trend} color={toneVar[tone]} width={96} height={40} />
        )}
      </div>

      {delta && (
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <span
            className={`inline-flex items-center gap-1 rounded-lg px-1.5 py-0.5 text-theme-xs font-medium ${
              sentimentClasses[delta.sentiment]
            }`}
          >
            <Arrow dir={delta.direction} />
            {delta.value}
          </span>
          {delta.note && (
            <span className="text-theme-xs text-gray-400">{delta.note}</span>
          )}
        </div>
      )}
    </div>
  );
}
