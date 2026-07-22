"use client";

import type { ButtonHTMLAttributes, ReactNode } from "react";

export type ButtonVariant =
  | "primary"
  | "secondary"
  | "outline"
  | "ghost"
  | "danger";

export type ButtonSize = "sm" | "md" | "lg";

export interface ButtonProps
  extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, "type"> {
  children?: ReactNode;
  variant?: ButtonVariant;
  size?: ButtonSize;
  /** Icon đứng trước nhãn. */
  startIcon?: ReactNode;
  /** Icon đứng sau nhãn. */
  endIcon?: ReactNode;
  /** Đang xử lý: hiện spinner, tự khoá nút, báo aria-busy. */
  loading?: boolean;
  /** Chiếm hết chiều ngang container — dùng cho form hẹp và mobile. */
  fullWidth?: boolean;
  /** Nút chỉ có icon. BẮT BUỘC kèm aria-label, nếu không thì screen reader đọc ra nút trống. */
  iconOnly?: boolean;
  /**
   * Mặc định "button" — CỐ Ý. Mặc định của HTML là "submit", nên một nút phụ
   * đặt trong <form> sẽ submit form ngoài ý muốn. Muốn submit thì khai rõ.
   */
  type?: "button" | "submit" | "reset";
}

/* Cao cố định theo size → nút, input, select đứng cạnh nhau luôn thẳng hàng. */
const sizeClasses: Record<ButtonSize, string> = {
  sm: "h-10 px-4 text-theme-sm gap-2",
  md: "h-11 px-5 text-theme-sm gap-2",
  lg: "h-12 px-6 text-base gap-2.5",
};

const iconOnlySizeClasses: Record<ButtonSize, string> = {
  sm: "h-10 w-10",
  md: "h-11 w-11",
  lg: "h-12 w-12",
};

const variantClasses: Record<ButtonVariant, string> = {
  /* primary & secondary đổ gradient — hai màu nút chủ lực của AIV Nexus.
     Xem /design-system/colors mục Gradient. */
  primary:
    "bg-gradient-primary border border-brand-400 shadow-theme-xs hover:bg-gradient-primary-hover",
  secondary:
    "bg-gradient-secondary border border-brand-200 shadow-theme-xs hover:bg-gradient-secondary-hover dark:border-brand-500/30",
  outline:
    "bg-white text-gray-700 ring-1 ring-inset ring-gray-300 hover:bg-gray-50 active:bg-gray-100 dark:bg-gray-800 dark:text-gray-400 dark:ring-gray-700 dark:hover:bg-white/[0.03] dark:hover:text-gray-300",
  ghost:
    "bg-transparent text-gray-700 hover:bg-gray-100 active:bg-gray-200 dark:text-gray-400 dark:hover:bg-white/[0.05] dark:hover:text-gray-300",
  danger:
    "bg-error-500 text-white shadow-theme-xs hover:bg-error-600 active:bg-error-700",
};

/* Class đổ gradient cho CHỮ. Chỉ bọc đúng phần nhãn — bọc cả nút thì
   `color: transparent` lan xuống icon và spinner, chúng tàng hình luôn. */
const labelGradient: Partial<Record<ButtonVariant, string>> = {
  primary: "text-gradient-primary",
  secondary: "text-gradient-secondary",
};

/* Icon KHÔNG dùng được gradient (currentColor sẽ thành transparent), nên
   cho nó màu đặc lấy từ mốc sáng nhất của gradient chữ — nhìn liền mạch
   mà vẫn hiện. */
const iconColor: Partial<Record<ButtonVariant, string>> = {
  primary: "text-white",
  secondary: "text-brand-deep",
};

function Spinner({ className = "" }: { className?: string }) {
  return (
    <svg
      className={`animate-spin ${className}`}
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
    >
      <circle
        cx="12"
        cy="12"
        r="10"
        stroke="currentColor"
        strokeWidth="4"
        className="opacity-25"
      />
      <path
        d="M12 2a10 10 0 0 1 10 10"
        stroke="currentColor"
        strokeWidth="4"
        strokeLinecap="round"
        className="opacity-90"
      />
    </svg>
  );
}

export default function Button({
  children,
  variant = "primary",
  size = "md",
  startIcon,
  endIcon,
  loading = false,
  fullWidth = false,
  iconOnly = false,
  type = "button",
  disabled = false,
  className = "",
  ...rest
}: ButtonProps) {
  /* Đang loading thì khoá luôn — chặn double-submit, không để người dùng bấm 2 lần. */
  const isDisabled = disabled || loading;

  return (
    <button
      type={type}
      disabled={isDisabled}
      aria-busy={loading || undefined}
      className={[
        "inline-flex items-center justify-center rounded-lg font-medium transition",
        /* Dùng token --shadow-focus-ring. focus-visible chứ không phải focus:
           bấm chuột thì không hiện vòng, dùng bàn phím mới hiện. */
        "outline-hidden focus-visible:shadow-focus-ring",
        "disabled:cursor-not-allowed disabled:opacity-50",
        iconOnly ? iconOnlySizeClasses[size] : sizeClasses[size],
        variantClasses[variant],
        fullWidth ? "w-full" : "",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
      {...rest}
    >
      {loading ? (
        <Spinner className={iconColor[variant] ?? ""} />
      ) : (
        startIcon && (
          <span className={`flex items-center ${iconColor[variant] ?? ""}`}>
            {startIcon}
          </span>
        )
      )}

      {!iconOnly &&
        children &&
        (labelGradient[variant] ? (
          <span className={labelGradient[variant]}>{children}</span>
        ) : (
          children
        ))}

      {!loading && endIcon && (
        <span className={`flex items-center ${iconColor[variant] ?? ""}`}>
          {endIcon}
        </span>
      )}
    </button>
  );
}
