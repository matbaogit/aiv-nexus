import type { Metadata } from "next";
import { DocHeader, DocSection, DoDont } from "../_components/Doc";

export const metadata: Metadata = {
  title: "Typography · AIV Design System",
};

const TITLE_SCALE = [
  { name: "text-title-2xl", size: "72 / 90" },
  { name: "text-title-xl", size: "60 / 72" },
  { name: "text-title-lg", size: "48 / 60" },
  { name: "text-title-md", size: "36 / 44" },
  { name: "text-title-sm", size: "30 / 38", note: "Tiêu đề trang — mặc định" },
];

const THEME_SCALE = [
  { name: "text-theme-xl", size: "20 / 30" },
  { name: "text-theme-sm", size: "14 / 20", note: "Chữ thân — mặc định" },
  { name: "text-theme-xs", size: "12 / 18", note: "Chú thích, nhãn phụ" },
];

export default function TypographyPage() {
  return (
    <>
      <DocHeader
        title="Typography"
        intro="Một font duy nhất: Inter. Hai thang chữ — title cho tiêu đề, theme cho nội dung."
        source="src/app/globals.css · src/app/layout.tsx"
      />

      <DocSection
        title="Font"
        desc="Inter, nạp qua next/font nên được self-host — không có request chặn render sang Google Fonts."
      >
        <div className="w-full">
          <p className="font-inter text-title-md text-gray-800 dark:text-white/90">
            Trí nhớ tổ chức
          </p>
          <p className="mt-2 text-theme-sm text-gray-500 dark:text-gray-400">
            Token:{" "}
            <code className="text-brand-600 dark:text-brand-400">
              --font-inter
            </code>{" "}
            → trỏ vào biến của next/font. Chữ thân dùng <code>font-inter</code>{" "}
            mặc định trên <code>body</code>, nên hầu như không phải gọi tên font.
          </p>
          <p className="mt-4 font-inter text-theme-sm text-gray-600 dark:text-gray-300">
            Tiếng Việt đủ dấu: ăn · ấy · ệ · ỗ · ự · ỹ · Nguyễn · Phượng
          </p>
          <div className="mt-4 rounded-xl bg-gray-50 p-4 dark:bg-white/[0.03]">
            <p className="text-theme-sm text-gray-600 dark:text-gray-400">
              <strong>Subset `vietnamese` là bắt buộc</strong>, không phải tuỳ
              chọn. Thiếu nó thì chữ có dấu rơi về font hệ thống — và UI lộ ra
              hai font lẫn lộn, thấy rõ nhất ở chữ hoa có dấu.
            </p>
          </div>
        </div>
      </DocSection>

      <DocSection
        title="Độ đậm"
        desc="Bốn mức là đủ. Inter là font biến thiên nên mọi mức đều nạp từ một file."
      >
        <div className="w-full space-y-2">
          {[
            { cls: "font-normal", n: "400", use: "Chữ thân" },
            { cls: "font-medium", n: "500", use: "Nhãn, nút, tiêu đề card" },
            { cls: "font-semibold", n: "600", use: "Tiêu đề mục" },
            { cls: "font-bold", n: "700", use: "Tiêu đề trang" },
          ].map((w) => (
            <div key={w.cls} className="flex flex-wrap items-baseline gap-4">
              <code className="w-32 shrink-0 text-theme-xs text-gray-400">
                {w.cls}
              </code>
              <code className="w-10 shrink-0 text-theme-xs text-gray-400">
                {w.n}
              </code>
              <p
                className={`${w.cls} text-theme-xl text-gray-800 dark:text-white/90`}
              >
                Trí nhớ tổ chức
              </p>
              <span className="text-theme-xs text-gray-400">{w.use}</span>
            </div>
          ))}
        </div>
      </DocSection>

      <DocSection
        title="Thang title"
        desc="Dùng cho tiêu đề. Đa số trang chỉ cần title-sm."
      >
        <div className="w-full space-y-3">
          {TITLE_SCALE.map((t) => (
            <div
              key={t.name}
              className="flex flex-wrap items-baseline gap-4 border-b border-gray-100 pb-3 last:border-0 dark:border-gray-800/50"
            >
              <code className="w-36 shrink-0 text-theme-xs text-gray-400">
                {t.name}
              </code>
              <code className="w-16 shrink-0 text-theme-xs text-gray-400">
                {t.size}
              </code>
              <p className={`${t.name} text-gray-800 dark:text-white/90`}>
                Trí nhớ tổ chức
              </p>
              {t.note && (
                <span className="text-theme-xs text-brand-500">{t.note}</span>
              )}
            </div>
          ))}
        </div>
      </DocSection>

      <DocSection title="Thang theme" desc="Dùng cho nội dung, nhãn, chú thích.">
        <div className="w-full space-y-3">
          {THEME_SCALE.map((t) => (
            <div
              key={t.name}
              className="flex flex-wrap items-baseline gap-4 border-b border-gray-100 pb-3 last:border-0 dark:border-gray-800/50"
            >
              <code className="w-36 shrink-0 text-theme-xs text-gray-400">
                {t.name}
              </code>
              <code className="w-16 shrink-0 text-theme-xs text-gray-400">
                {t.size}
              </code>
              <p className={`${t.name} text-gray-800 dark:text-white/90`}>
                Một volunteer im lặng 3 ngày đang chặn 3 team
              </p>
              {t.note && (
                <span className="text-theme-xs text-brand-500">{t.note}</span>
              )}
            </div>
          ))}
        </div>
      </DocSection>

      <DocSection title="Nên / Không nên">
        <div className="w-full">
          <DoDont
            dos={[
              "Dùng token thang chữ (text-theme-sm), không dùng text-[13px]",
              "Tiêu đề trang: text-title-sm + font-bold",
              "Chữ phụ: text-gray-500, không giảm cỡ chữ để làm nó nhạt đi",
            ]}
            donts={[
              "Trộn font khác vào — hệ thống chỉ có Inter",
              "Dùng cỡ chữ tuỳ ý ngoài thang",
              "Chữ dưới 12px — đọc không nổi, nhất là tiếng Việt có dấu",
            ]}
          />
        </div>
      </DocSection>
    </>
  );
}
