"use client";

import type { RiskLevel } from "@/lib/api";
import { RISK_LABEL, RISK_ORDER } from "@/lib/wording";
import ButtonGroup from "@/components/ui/button/ButtonGroup";
import Button from "@/components/ui/button/Button";

/**
 * Badge số lượng dạng thông báo — đặt ở slot endIcon (icon phải) của mỗi nút.
 * >0 → đỏ đặc nổi bật (như chấm thông báo); =0 → xám nhạt (không có gì để báo,
 * đỏ số 0 gây hiểu nhầm là cảnh báo). Tròn cho 1 chữ số, bo dài cho nhiều số.
 */
function CountBadge({ n }: { n: number }) {
  return (
    <span
      className={[
        "inline-flex h-4 min-w-4 items-center justify-center rounded-full px-1",
        "text-[9px] font-bold leading-none tabular-nums",
        n > 0
          ? "bg-error-500 text-white"
          : "bg-gray-200 text-gray-500 dark:bg-white/10 dark:text-gray-400",
      ].join(" ")}
    >
      {n}
    </span>
  );
}

/**
 * Dải lọc Pulse — Secondary Button Group with Right Icon (DS). 4 mục: "Tất cả"
 * + 3 mức rủi ro, mỗi nút kèm badge số lượng (đỏ). Bấm để lọc danh sách bên
 * dưới: nút đang chọn tô đậm (secondary), còn lại để nhạt (outline); bấm lại
 * mức đang chọn để bỏ về "Tất cả". Nắm ngay "nặng cỡ nào" trước khi đọc thẻ.
 */
export default function RiskSummary({
  counts,
  active,
  onSelect,
}: {
  counts: Record<RiskLevel, number>;
  active: RiskLevel | null;
  onSelect: (lvl: RiskLevel | null) => void;
}) {
  const total = counts.high + counts.at_risk + counts.watch;

  return (
    /* Cuộn ngang khi hẹp thay vì vỡ hàng — nhóm nút liền mạch không xuống dòng. */
    <div className="-mx-1 overflow-x-auto px-1 pb-1">
      <ButtonGroup ariaLabel="Lọc theo mức rủi ro">
        <Button
          variant={active === null ? "secondary" : "outline"}
          size="sm"
          aria-pressed={active === null}
          onClick={() => onSelect(null)}
          endIcon={<CountBadge n={total} />}
        >
          Tất cả
        </Button>
        {RISK_ORDER.map((lvl) => {
          const isActive = active === lvl;
          return (
            <Button
              key={lvl}
              variant={isActive ? "secondary" : "outline"}
              size="sm"
              aria-pressed={isActive}
              onClick={() => onSelect(isActive ? null : lvl)}
              endIcon={<CountBadge n={counts[lvl]} />}
            >
              {RISK_LABEL[lvl]}
            </Button>
          );
        })}
      </ButtonGroup>
    </div>
  );
}
