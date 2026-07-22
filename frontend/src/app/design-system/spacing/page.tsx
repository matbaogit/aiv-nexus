import type { Metadata } from "next";
import { DocHeader, DocSection } from "../_components/Doc";

export const metadata: Metadata = {
  title: "Spacing & Radius · AIV Design System",
};

const SPACING = [
  { cls: "gap-2", px: "8px", use: "Icon ↔ nhãn, các badge cạnh nhau" },
  { cls: "gap-3", px: "12px", use: "Các nút cạnh nhau" },
  { cls: "gap-4", px: "16px", use: "Các item trong một danh sách" },
  { cls: "gap-6", px: "24px", use: "Giữa các card, giữa các khối" },
  { cls: "p-5", px: "20px", use: "Ruột card nhỏ" },
  { cls: "p-6", px: "24px", use: "Ruột card chuẩn" },
];

const RADIUS = [
  { cls: "rounded-lg", px: "8px", use: "Nút, input, badge vuông" },
  { cls: "rounded-xl", px: "12px", use: "Khối lồng bên trong card" },
  { cls: "rounded-2xl", px: "16px", use: "Card, panel — mặc định" },
  { cls: "rounded-full", px: "∞", use: "Badge, avatar, chấm trạng thái" },
];

const SHADOW = [
  { cls: "shadow-theme-xs", use: "Nút primary" },
  { cls: "shadow-theme-sm", use: "Card nổi nhẹ" },
  { cls: "shadow-theme-lg", use: "Dropdown, popover" },
  { cls: "shadow-focus-ring", use: "Vòng focus bàn phím" },
];

const BREAKPOINTS = [
  { name: "2xsm", px: "375px" },
  { name: "xsm", px: "425px" },
  { name: "sm", px: "640px" },
  { name: "md", px: "768px" },
  { name: "lg", px: "1024px", note: "Sidebar hiện ra" },
  { name: "xl", px: "1280px" },
  { name: "2xl", px: "1536px" },
  { name: "3xl", px: "2000px" },
];

export default function SpacingPage() {
  return (
    <>
      <DocHeader
        title="Spacing & Radius"
        intro="Khoảng cách theo thang 4px của Tailwind. Bo góc thì càng lớn càng ra ngoài — nút 8px, card 16px."
        source="src/app/globals.css"
      />

      <DocSection
        title="Khoảng cách"
        desc="Thang 4px. Không dùng giá trị lẻ như gap-[7px] — lệch một chỗ là lộ ra ngay khi xếp cạnh nhau."
      >
        <div className="w-full space-y-3">
          {SPACING.map((s) => (
            <div key={s.cls} className="flex flex-wrap items-center gap-4">
              <code className="w-20 shrink-0 text-theme-xs text-gray-400">
                {s.cls}
              </code>
              <code className="w-12 shrink-0 text-theme-xs text-gray-400">
                {s.px}
              </code>
              <div
                className="h-4 rounded bg-brand-500"
                style={{ width: s.px }}
              />
              <span className="text-theme-sm text-gray-500 dark:text-gray-400">
                {s.use}
              </span>
            </div>
          ))}
        </div>
      </DocSection>

      <DocSection
        title="Bo góc"
        desc="Quy tắc: khối càng ở ngoài, bo càng lớn. Card 2xl bọc khối xl bọc nút lg."
      >
        <div className="grid w-full grid-cols-2 gap-4 sm:grid-cols-4">
          {RADIUS.map((r) => (
            <div key={r.cls}>
              <div
                className={`flex h-20 items-center justify-center border-2 border-brand-500 bg-brand-50 dark:bg-brand-500/10 ${r.cls}`}
              >
                <span className="text-theme-xs text-brand-600 dark:text-brand-400">
                  {r.px}
                </span>
              </div>
              <p className="mt-1.5 text-theme-xs font-medium text-gray-800 dark:text-white/90">
                {r.cls}
              </p>
              <p className="text-theme-xs text-gray-400">{r.use}</p>
            </div>
          ))}
        </div>
      </DocSection>

      <DocSection title="Đổ bóng" desc="Bóng để tách lớp, không phải để trang trí.">
        <div className="grid w-full grid-cols-2 gap-4 sm:grid-cols-4">
          {SHADOW.map((s) => (
            <div key={s.cls}>
              <div
                className={`flex h-20 items-center justify-center rounded-xl bg-white dark:bg-gray-800 ${s.cls}`}
              >
                <span className="text-theme-xs text-gray-400">abc</span>
              </div>
              <p className="mt-1.5 text-theme-xs font-medium text-gray-800 dark:text-white/90">
                {s.cls}
              </p>
              <p className="text-theme-xs text-gray-400">{s.use}</p>
            </div>
          ))}
        </div>
      </DocSection>

      <DocSection
        title="Breakpoint"
        desc="Ngoài thang mặc định của Tailwind, hệ thống thêm 2xsm · xsm · 3xl."
      >
        <div className="w-full overflow-x-auto">
          <table className="w-full min-w-[420px] text-left text-theme-sm">
            <tbody>
              {BREAKPOINTS.map((b) => (
                <tr
                  key={b.name}
                  className="border-b border-gray-100 last:border-0 dark:border-gray-800/50"
                >
                  <td className="py-2 pr-6">
                    <code className="text-brand-600 dark:text-brand-400">
                      {b.name}
                    </code>
                  </td>
                  <td className="py-2 pr-6 text-gray-500 dark:text-gray-400">
                    {b.px}
                  </td>
                  <td className="py-2 text-theme-xs text-gray-400">
                    {b.note ?? ""}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </DocSection>
    </>
  );
}
