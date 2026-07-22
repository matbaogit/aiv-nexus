import type { ReactNode, HTMLAttributes } from "react";

export type CardTone = "default" | "brand" | "success" | "warning" | "error";

/* Card nhấn mạnh: viền + nền phớt theo tone. Chỉ dùng khi thứ trong card thật
   sự cần chú ý — tô màu mọi card thì chẳng card nào nổi. */
const toneClasses: Record<CardTone, string> = {
  default:
    "border-gray-200 bg-white dark:border-gray-800 dark:bg-white/[0.03]",
  brand:
    "border-brand-500/40 bg-brand-25 dark:border-brand-500/30 dark:bg-brand-500/10",
  success:
    "border-success-500/40 bg-success-25 dark:border-success-500/30 dark:bg-success-500/10",
  warning:
    "border-warning-500/40 bg-warning-25 dark:border-warning-500/30 dark:bg-warning-500/10",
  error:
    "border-error-500/40 bg-error-25 dark:border-error-500/30 dark:bg-error-500/10",
};

export interface CardProps extends HTMLAttributes<HTMLDivElement> {
  children: ReactNode;
  tone?: CardTone;
  /** Nhấc lên khi hover — chỉ bật khi cả card bấm được. */
  interactive?: boolean;
  className?: string;
}

/**
 * Khối gom nội dung liên quan. Ghép từ Card + CardHeader/CardBody/CardFooter
 * thay vì nhồi hết vào props — card trong sản phẩm quá khác nhau để nhét vừa
 * một API cứng.
 *
 * Bo góc theo tầng: Card 2xl → khối trong xl → nút lg.
 */
export function Card({
  children,
  tone = "default",
  interactive = false,
  className = "",
  ...rest
}: CardProps) {
  return (
    <div
      className={[
        "overflow-hidden rounded-2xl border transition",
        toneClasses[tone],
        interactive
          ? "hover:-translate-y-0.5 hover:border-brand-500/60 hover:shadow-theme-md"
          : "",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
      {...rest}
    >
      {children}
    </div>
  );
}

export interface CardHeaderProps {
  title: ReactNode;
  desc?: ReactNode;
  /** Góc phải: badge, nút icon, menu. */
  action?: ReactNode;
  className?: string;
}

export function CardHeader({
  title,
  desc,
  action,
  className = "",
}: CardHeaderProps) {
  return (
    <div className={`flex items-start justify-between gap-3 px-5 pt-5 ${className}`}>
      <div className="min-w-0">
        <h3 className="truncate text-base font-semibold text-gray-800 dark:text-white/90">
          {title}
        </h3>
        {desc && (
          <p className="mt-1 text-theme-sm text-gray-500 dark:text-gray-400">
            {desc}
          </p>
        )}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}

export function CardBody({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return <div className={`px-5 py-4 ${className}`}>{children}</div>;
}

/**
 * Chân card — thông tin phụ: số bình luận, hạn, người làm.
 * Có đường kẻ trên: nó tách "nội dung" khỏi "siêu dữ liệu".
 */
export function CardFooter({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`flex flex-wrap items-center gap-4 border-t border-gray-100 px-5 py-3 dark:border-gray-800 ${className}`}
    >
      {children}
    </div>
  );
}

/** Một mục siêu dữ liệu ở chân card: icon + giá trị. */
export function CardMeta({
  icon,
  children,
  className = "",
}: {
  icon?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 text-theme-sm text-gray-500 dark:text-gray-400 ${className}`}
    >
      {icon}
      {children}
    </span>
  );
}
