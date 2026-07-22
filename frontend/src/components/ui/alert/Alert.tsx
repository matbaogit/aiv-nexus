"use client";

import type { ReactNode } from "react";
import Link from "next/link";

export type AlertVariant = "success" | "info" | "warning" | "error";

export interface AlertAction {
  label: string;
  onClick?: () => void;
  href?: string;
  /** Hành động chính của alert — in đậm màu brand. Mỗi alert tối đa một cái. */
  primary?: boolean;
}

export interface AlertProps {
  variant: AlertVariant;
  /** Chuyện gì vừa xảy ra. Bắt buộc. */
  title: string;
  /** Chi tiết + cần làm gì. Bỏ trống được — tin đơn giản thì tiêu đề là đủ. */
  description?: ReactNode;
  /** Có hàm này thì hiện nút ✕. Không có thì alert không đóng được. */
  onClose?: () => void;
  /** Tối đa 2–3 hành động. Nhiều hơn thì đây không còn là alert. */
  actions?: AlertAction[];
}

const VARIANT = {
  success: {
    /* Gradient phớt từ TRÁI rồi tan vào nền card: đủ để mắt bắt được mức
       nghiêm trọng, không tô kín cả khối làm chữ khó đọc. */
    tint: "from-success-50 dark:from-success-500/15",
    badge: "bg-success-500",
    ring: "ring-success-500/20 dark:ring-success-500/25",
  },
  info: {
    tint: "from-blue-light-50 dark:from-blue-light-500/15",
    badge: "bg-blue-light-500",
    ring: "ring-blue-light-500/20 dark:ring-blue-light-500/25",
  },
  warning: {
    tint: "from-warning-50 dark:from-warning-500/15",
    badge: "bg-warning-500",
    ring: "ring-warning-500/20 dark:ring-warning-500/25",
  },
  error: {
    tint: "from-error-50 dark:from-error-500/15",
    badge: "bg-error-500",
    ring: "ring-error-500/20 dark:ring-error-500/25",
  },
} as const;

/* Glyph trong huy hiệu tròn. Nét trắng trên nền màu đặc → tương phản cao,
   nhận ra được ngay cả khi chỉ liếc qua. */
const GLYPH: Record<AlertVariant, ReactNode> = {
  success: (
    <path
      d="M4 8.5 6.8 11.2 12 5.5"
      stroke="white"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      fill="none"
    />
  ),
  error: (
    <path
      d="M5.5 5.5l5 5m0-5l-5 5"
      stroke="white"
      strokeWidth="1.8"
      strokeLinecap="round"
      fill="none"
    />
  ),
  warning: (
    <path
      d="M8 4.6v4.2M8 11.2h.01"
      stroke="white"
      strokeWidth="1.8"
      strokeLinecap="round"
      fill="none"
    />
  ),
  info: (
    <path
      d="M8 7.4v4M8 4.8h.01"
      stroke="white"
      strokeWidth="1.8"
      strokeLinecap="round"
      fill="none"
    />
  ),
};

export default function Alert({
  variant,
  title,
  description,
  onClose,
  actions,
}: AlertProps) {
  const v = VARIANT[variant];

  return (
    <div
      /* alert = tin khẩn, cắt ngang thứ screen reader đang đọc.
         status = tin thường, đọc khi rảnh. Đặt sai thì hoặc là quấy rối người
         dùng, hoặc là họ không bao giờ biết có lỗi. */
      role={variant === "error" ? "alert" : "status"}
      className={`relative overflow-hidden rounded-2xl bg-white ring-1 shadow-theme-xs dark:bg-white/[0.03] ${v.ring}`}
    >
      {/* Lớp gradient nằm dưới nội dung, pointer-events-none để không nuốt click */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 bg-gradient-to-r to-transparent ${v.tint}`}
      />

      <div className="relative flex gap-3 p-4">
        <span
          aria-hidden="true"
          className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full ${v.badge}`}
        >
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
            {GLYPH[variant]}
          </svg>
        </span>

        <div className="min-w-0 flex-1">
          <p className="text-base font-semibold text-gray-800 dark:text-white/90">
            {title}
          </p>

          {description && (
            <div className="mt-1 text-theme-sm leading-relaxed text-gray-500 dark:text-gray-400">
              {description}
            </div>
          )}

          {actions && actions.length > 0 && (
            <div className="mt-3 flex flex-wrap items-center gap-4">
              {actions.map((a) => {
                const cls = `rounded text-theme-sm font-medium outline-hidden focus-visible:shadow-focus-ring ${
                  a.primary
                    ? "text-brand-600 hover:text-brand-700 dark:text-brand-400"
                    : "text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-300"
                }`;
                return a.href ? (
                  <Link key={a.label} href={a.href} className={cls}>
                    {a.label}
                  </Link>
                ) : (
                  <button
                    key={a.label}
                    type="button"
                    onClick={a.onClick}
                    className={cls}
                  >
                    {a.label}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng thông báo"
            className="-mr-1 -mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-gray-400 outline-hidden transition-colors hover:bg-black/5 hover:text-gray-600 focus-visible:shadow-focus-ring dark:hover:bg-white/10 dark:hover:text-gray-300"
          >
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
              <path
                d="M4 4l8 8M12 4l-8 8"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
              />
            </svg>
          </button>
        )}
      </div>
    </div>
  );
}
