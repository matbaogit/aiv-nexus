"use client";

import type { ReactNode } from "react";

export interface ButtonGroupProps {
  children: ReactNode;
  /** Nhãn cho screen reader, vd "Chọn mức severity". */
  ariaLabel?: string;
  className?: string;
}

/**
 * Gộp nhiều <Button> thành một khối liền: chỉ bo góc ngoài cùng, các cạnh
 * trong dính nhau.
 *
 * Dùng khi các nút là **cùng một nhóm lựa chọn** (lọc theo severity, đổi
 * khoảng thời gian). KHÔNG dùng để xếp các hành động rời nhau — "Lưu" cạnh
 * "Xoá" mà dính liền thì trông như một lựa chọn duy nhất, dễ bấm nhầm.
 *
 * role="group" để screen reader đọc chúng như một khối, không phải 3 nút lạc nhau.
 */
export default function ButtonGroup({
  children,
  ariaLabel,
  className = "",
}: ButtonGroupProps) {
  return (
    <div
      role="group"
      aria-label={ariaLabel}
      className={[
        "inline-flex isolate",
        /* Bo góc ngoài, phẳng góc trong. z-10 khi focus để vòng focus không bị
           nút kế bên đè lên. */
        "[&>button]:rounded-none",
        "[&>button:first-child]:rounded-l-lg",
        "[&>button:last-child]:rounded-r-lg",
        "[&>button:not(:first-child)]:-ml-px",
        "[&>button:focus-visible]:z-10",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
    >
      {children}
    </div>
  );
}
