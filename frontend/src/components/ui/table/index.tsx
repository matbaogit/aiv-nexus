import type { ReactNode } from "react";

/**
 * Bảng.
 *
 * Bản trước là VỎ RỖNG — `min-w-full` và className trống, không một dòng style.
 * Dùng nó vẫn phải tự style từ đầu, nên mỗi trang lại ra một kiểu bảng khác
 * nhau. Giờ style nằm sẵn trong component; chỗ gọi chỉ truyền dữ liệu.
 *
 * Bọc trong <TableWrap> để bảng rộng CUỘN TRONG KHUNG của nó, thay vì đẩy cả
 * trang trượt ngang.
 */

export function TableWrap({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`overflow-x-auto rounded-2xl border border-gray-200 dark:border-gray-800 ${className}`}
    >
      {children}
    </div>
  );
}

export function Table({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <table
      className={`w-full min-w-[560px] text-left text-theme-sm ${className}`}
    >
      {children}
    </table>
  );
}

export function TableHeader({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <thead
      className={`bg-gray-50 text-theme-xs uppercase text-gray-400 dark:bg-white/[0.03] ${className}`}
    >
      {children}
    </thead>
  );
}

export function TableBody({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return <tbody className={className}>{children}</tbody>;
}

export function TableRow({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <tr
      className={`border-t border-gray-100 first:border-t-0 dark:border-gray-800/60 ${className}`}
    >
      {children}
    </tr>
  );
}

export function TableCell({
  children,
  isHeader = false,
  /** Căn phải cho cột số — số căn trái rất khó so sánh khi nhìn dọc. */
  align = "left",
  className = "",
}: {
  children: ReactNode;
  isHeader?: boolean;
  align?: "left" | "right";
  className?: string;
}) {
  const Tag = isHeader ? "th" : "td";
  return (
    <Tag
      className={`px-4 py-3 ${align === "right" ? "text-right" : ""} ${
        isHeader ? "font-medium" : "text-gray-700 dark:text-gray-300"
      } ${className}`}
    >
      {children}
    </Tag>
  );
}

/** Bảng rỗng — nói rõ vì sao rỗng và làm gì tiếp, đừng để trắng trơn. */
export function TableEmpty({
  colSpan,
  children,
}: {
  colSpan: number;
  children: ReactNode;
}) {
  return (
    <tr>
      <td
        colSpan={colSpan}
        className="px-4 py-8 text-center text-theme-sm text-gray-400"
      >
        {children}
      </td>
    </tr>
  );
}
