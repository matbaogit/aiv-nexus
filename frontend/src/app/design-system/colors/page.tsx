import type { Metadata } from "next";
import { DocHeader, DocSection } from "../_components/Doc";

export const metadata: Metadata = {
  title: "Màu sắc · AIV Design System",
};

const BRAND_RAMP = [
  { step: "25", hex: "#faf7ff" },
  { step: "50", hex: "#f4eeff" },
  { step: "100", hex: "#eee6ff", anchor: "logo" },
  { step: "200", hex: "#dcc9ff" },
  { step: "300", hex: "#c3a6fa" },
  { step: "400", hex: "#8e62ef", anchor: "logo" },
  { step: "500", hex: "#723ceb", anchor: "logo · chính" },
  { step: "600", hex: "#5f2bd1" },
  { step: "700", hex: "#4f23b4" },
  { step: "800", hex: "#481fa5", anchor: "logo" },
  { step: "900", hex: "#3a1a82" },
  { step: "950", hex: "#241052" },
];

/* Mốc gradient — điểm cuối do thiết kế chốt, KHÔNG thuộc thang brand-* 12 bậc. */
const GRADIENT_STOPS = [
  { token: "brand-deep", hex: "#3e00ca", use: "Chữ nút phụ — đầu" },
  { token: "brand-abyss", hex: "#170343", use: "Chữ nút phụ — cuối" },
  { token: "brand-mist", hex: "#ebe2ff", use: "Nền nút phụ — cuối" },
  { token: "brand-glow", hex: "#bda0ff", use: "Chữ nút chính — cuối" },
  { token: "brand-haze", hex: "#f3edff", use: "Nền thanh menu — cuối" },
];

const GRADIENTS = [
  { name: "--gradient-primary", cls: "bg-gradient-primary", desc: "Nền nút chính", stops: "brand-500 → brand-800" },
  { name: "--gradient-primary-text", cls: "", desc: "Chữ nút chính", stops: "#fff → brand-glow" },
  { name: "--gradient-secondary", cls: "bg-gradient-secondary", desc: "Nền nút phụ", stops: "#fff → brand-mist" },
  { name: "--gradient-secondary-text", cls: "", desc: "Chữ nút phụ", stops: "brand-deep → brand-abyss" },
  { name: "--gradient-success", cls: "bg-gradient-success", desc: "Nền khối trạng thái", stops: "success-500 → success-700" },
  { name: "--gradient-warning", cls: "bg-gradient-warning", desc: "Nền khối trạng thái", stops: "warning-500 → warning-700" },
  { name: "--gradient-error", cls: "bg-gradient-error", desc: "Nền khối trạng thái", stops: "error-500 → error-700" },
  { name: "--gradient-sidebar", cls: "bg-gradient-sidebar", desc: "Nền thanh menu — dùng CHUNG sản phẩm + design system", stops: "#fff → brand-haze · 186deg" },
  { name: "--gradient-brand-soft", cls: "bg-gradient-brand-soft", desc: "Nền phớt — card, banner", stops: "brand-50 → brand-mist" },
  { name: "--gradient-success-soft", cls: "bg-gradient-success-soft", desc: "Nền phớt", stops: "success-50 → #fff" },
  { name: "--gradient-error-soft", cls: "bg-gradient-error-soft", desc: "Nền phớt", stops: "error-50 → #fff" },
];

/* Thang xám. `on` = tương phản trên nền TRẮNG, đo thật bằng công thức WCAG. */
const GRAY_RAMP = [
  { step: "25", hex: "#fcfcfd", on: null, use: "Nền trang rất nhạt" },
  { step: "50", hex: "#f9fafb", on: null, use: "Nền trang (body), nền đầu bảng" },
  { step: "100", hex: "#f2f4f7", on: null, use: "Nền hover, khối chìm" },
  { step: "200", hex: "#e4e7ec", on: null, use: "Viền — mặc định" },
  { step: "300", hex: "#d0d5dd", on: null, use: "Viền ô nhập" },
  { step: "400", hex: "#98a2b3", on: 2.58, use: "CHỈ trang trí / icon. Không dùng cho chữ trên nền sáng" },
  { step: "500", hex: "#667085", on: 4.97, use: "Chữ phụ, chú thích — mức nhạt nhất còn đọc được" },
  { step: "600", hex: "#475467", on: 7.69, use: "Chữ thân phụ" },
  { step: "700", hex: "#344054", on: 10.46, use: "Nhãn, chữ thân" },
  { step: "800", hex: "#1d2939", on: 14.7, use: "Tiêu đề — mặc định" },
  { step: "900", hex: "#101828", on: 17.75, use: "Nền dark mode, chữ đậm nhất" },
  { step: "950", hex: "#0c111d", on: 18.86, use: "Nền dark mode sâu nhất" },
];

const STATUS = [
  { name: "success", hex: "#12b76a", use: "Hoàn thành, confidence cao" },
  { name: "warning", hex: "#f79009", use: "Im lặng quá ngưỡng, severity MEDIUM" },
  { name: "error", hex: "#f04438", use: "Bị chặn, severity HIGH" },
];

const SEMANTIC = [
  { token: "--color-volunteer", maps: "brand-500", use: "Vai trò volunteer — nút thắt của kịch bản demo" },
  { token: "--color-staff", maps: "gray-500", use: "Vai trò staff" },
  { token: "--color-severity-high", maps: "error-500", use: "Alert HIGH (Rule 1 + Rule 2)" },
  { token: "--color-severity-medium", maps: "warning-500", use: "Alert MEDIUM" },
  { token: "--color-severity-low", maps: "blue-light-500", use: "Alert LOW" },
  { token: "--color-status-blocked", maps: "error-500", use: "Task đang bị chặn" },
  { token: "--color-status-stale", maps: "warning-500", use: "Task im lặng quá ngưỡng" },
  { token: "--color-status-done", maps: "success-500", use: "Task xong" },
  { token: "--color-confidence-high", maps: "success-500", use: "Extraction tin cậy cao (Epic A)" },
  { token: "--color-confidence-low", maps: "warning-500", use: "Extraction tin cậy thấp" },
];

export default function ColorsPage() {
  return (
    <>
      <DocHeader
        title="Màu sắc"
        intro="Ba tầng: primitive → semantic → component. Component gọi màu theo nghĩa, không gọi theo mắt nhìn."
        source="src/app/globals.css"
      />

      <DocSection
        title="Ba tầng token"
        desc="Luật: không component nào được hardcode hex. Đổi brand thì sửa đúng một chỗ."
      >
        <pre className="w-full overflow-x-auto rounded-xl bg-gray-50 p-4 text-theme-xs leading-relaxed text-gray-700 dark:bg-black/20 dark:text-gray-300">
          {`primitive     #723CEB                        ← giá trị thô, lấy từ logo
     ↓
semantic      --color-brand-500              ← "màu thương hiệu"
              --color-volunteer              ← "vai trò volunteer"
     ↓
component     bg-brand-500 · text-brand-600  ← chỗ dùng thật`}
        </pre>
      </DocSection>

      <DocSection
        title="Thang brand"
        desc="12 bậc. Bốn bậc có ▲ là màu trích thẳng từ file logo — không phải tự chọn cho hợp mắt, nên UI và logo không bao giờ lệch tông."
      >
        <div className="grid w-full grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-6">
          {BRAND_RAMP.map((c) => (
            <div key={c.step}>
              <div
                className="h-16 w-full rounded-lg border border-gray-200 dark:border-gray-800"
                style={{ backgroundColor: c.hex }}
              />
              <p className="mt-1.5 text-theme-xs font-medium text-gray-800 dark:text-white/90">
                brand-{c.step}
              </p>
              <p className="text-theme-xs text-gray-400">{c.hex}</p>
              {c.anchor && (
                <span className="mt-1 inline-block text-[10px] font-medium text-brand-500">
                  ▲ {c.anchor}
                </span>
              )}
            </div>
          ))}
        </div>
      </DocSection>

      <DocSection
        title="Màu trung tính"
        desc="Xám gánh phần lớn giao diện: chữ, viền, nền. Đây là dãy ám xanh nhẹ (không phải xám trung tính tuyệt đối) — nó đứng cạnh tím brand mà không bị vàng vọt."
      >
        <div className="w-full space-y-1">
          {GRAY_RAMP.map((c) => (
            <div
              key={c.step}
              className="flex flex-wrap items-center gap-4 rounded-lg py-1.5"
            >
              <div
                className="h-9 w-16 shrink-0 rounded-lg border border-gray-200 dark:border-gray-800"
                style={{ backgroundColor: c.hex }}
              />
              <code className="w-20 shrink-0 text-theme-xs text-gray-500">
                gray-{c.step}
              </code>
              <code className="w-16 shrink-0 text-theme-xs text-gray-500">
                {c.hex}
              </code>
              <span className="w-24 shrink-0 text-theme-xs">
                {c.on ? (
                  <span
                    className={
                      c.on >= 4.5
                        ? "text-success-600 dark:text-success-400"
                        : "text-error-600 dark:text-error-400"
                    }
                  >
                    {c.on.toFixed(2)}:1 {c.on >= 4.5 ? "✓" : "✗"}
                  </span>
                ) : (
                  <span className="text-gray-500">— không dùng cho chữ</span>
                )}
              </span>
              <span className="text-theme-sm text-gray-600 dark:text-gray-400">
                {c.use}
              </span>
            </div>
          ))}
        </div>
      </DocSection>

      <DocSection
        title="⚠ gray-400 KHÔNG dùng được cho chữ trên nền sáng"
        desc="Đây là số đo thật, không phải cảm tính."
      >
        <div className="w-full space-y-4">
          <div className="rounded-xl border border-gray-200 bg-white p-5 dark:border-gray-800">
            <p className="text-theme-sm text-gray-400">
              Chữ này là gray-400 trên nền trắng — 2.58:1. Trượt cả chuẩn chữ
              lớn (3:1), nói gì tới chữ thường (4.5:1).
            </p>
            <p className="mt-3 text-theme-sm text-gray-500">
              Chữ này là gray-500 — 4.97:1, đạt AA. Nhìn gần như nhau, nhưng một
              cái đọc được và một cái thì không.
            </p>
          </div>

          <div className="rounded-xl border border-error-500/40 bg-error-50 p-4 dark:bg-error-500/10">
            <p className="text-theme-sm text-gray-700 dark:text-gray-300">
              <strong>
                Chữ nhạt là chỗ dễ sai nhất, vì trên màn hình tốt của người
                thiết kế thì nó vẫn đọc được.
              </strong>{" "}
              Người dùng ngồi cạnh cửa sổ, hoặc dùng laptop cũ, thì không.
              <br />
              <br />
              Quy tắc: <strong>trên nền sáng, nhạt nhất là gray-500</strong>.
              gray-400 chỉ để tô icon trang trí hoặc viền.
            </p>
          </div>
        </div>
      </DocSection>

      <DocSection
        title="Nền tối thì ngược lại"
        desc="Cùng một token, đảo vai trò hoàn toàn."
      >
        <div className="w-full space-y-3">
          <div className="rounded-xl bg-gray-900 p-5">
            <p className="text-theme-sm text-gray-400">
              gray-400 trên gray-900 — 6.89:1, đạt AA. Chính con số vừa trượt ở
              nền sáng.
            </p>
            <p className="mt-3 text-theme-sm text-gray-500">
              gray-500 trên gray-900 — 3.57:1, chỉ đạt cho chữ lớn.
            </p>
          </div>
          <div className="rounded-xl bg-gray-50 p-4 dark:bg-white/[0.03]">
            <p className="text-theme-sm text-gray-600 dark:text-gray-400">
              Vì thế cặp <code>text-gray-500 dark:text-gray-400</code> là đúng —{" "}
              <strong>không phải thói quen chép code</strong>. Mỗi theme lấy bậc
              đọc được của theme đó. Dùng cùng một bậc cho cả hai là kiểu gì cũng
              hỏng một bên.
            </p>
          </div>
        </div>
      </DocSection>

      <DocSection
        title="Trắng, đen, và nền dark"
        desc="Ba token riêng, và một cái tên nói dối."
      >
        <div className="w-full space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            {[
              { t: "--color-white", hex: "#ffffff", use: "Nền card ở light mode" },
              { t: "--color-black", hex: "#101828", use: "Chữ đậm nhất" },
              { t: "--color-gray-dark", hex: "#1a2231", use: "Nền panel ở dark mode" },
            ].map((c) => (
              <div
                key={c.t}
                className="rounded-xl border border-gray-200 p-3 dark:border-gray-800"
              >
                <div
                  className="h-12 w-full rounded-lg border border-gray-200 dark:border-gray-700"
                  style={{ backgroundColor: c.hex }}
                />
                <code className="mt-2 block text-theme-xs text-brand-600 dark:text-brand-400">
                  {c.t}
                </code>
                <p className="text-theme-xs text-gray-500">{c.hex}</p>
                <p className="mt-1 text-theme-xs text-gray-600 dark:text-gray-400">
                  {c.use}
                </p>
              </div>
            ))}
          </div>

          <div className="rounded-xl border border-warning-500/40 bg-warning-50 p-4 dark:bg-warning-500/10">
            <p className="text-theme-sm text-gray-700 dark:text-gray-300">
              <strong>
                <code>--color-black</code> không phải màu đen.
              </strong>{" "}
              Nó là <code>#101828</code> — <strong>trùng khít gray-900</strong>,
              một màu xanh-đen chứ không phải <code>#000</code>. Đây là chủ ý
              (đen tuyệt đối trên nền trắng là 21:1, chói và gắt), nhưng{" "}
              <strong>cái tên thì nói dối</strong>. Ai gõ{" "}
              <code>text-black</code> mà tưởng được <code>#000</code> sẽ nhận
              thứ khác. Cần đen thật thì viết thẳng{" "}
              <code>text-[#000]</code> và nói rõ vì sao.
            </p>
          </div>
        </div>
      </DocSection>

      <DocSection
        title="Dùng xám nào cho việc gì"
        desc="Tra nhanh. Cột dark là bậc tương ứng ở theme tối."
      >
        <div className="w-full overflow-x-auto">
          <table className="w-full min-w-[560px] text-left text-theme-sm">
            <thead>
              <tr className="border-b border-gray-200 text-theme-xs uppercase text-gray-500 dark:border-gray-800">
                <th className="pb-2 pr-4 font-medium">Việc</th>
                <th className="pb-2 pr-4 font-medium">Light</th>
                <th className="pb-2 font-medium">Dark</th>
              </tr>
            </thead>
            <tbody>
              {[
                ["Tiêu đề", "text-gray-800", "dark:text-white/90"],
                ["Chữ thân", "text-gray-700", "dark:text-gray-300"],
                ["Chữ phụ, chú thích", "text-gray-500", "dark:text-gray-400"],
                ["Viền", "border-gray-200", "dark:border-gray-800"],
                ["Viền ô nhập", "border-gray-300", "dark:border-gray-700"],
                ["Nền trang", "bg-gray-50", "dark:bg-gray-900"],
                ["Nền card", "bg-white", "dark:bg-white/[0.03]"],
                ["Nền hover", "bg-gray-100", "dark:bg-white/[0.05]"],
              ].map(([k, l, d]) => (
                <tr
                  key={k}
                  className="border-b border-gray-100 last:border-0 dark:border-gray-800/50"
                >
                  <td className="py-2.5 pr-4 text-gray-600 dark:text-gray-400">
                    {k}
                  </td>
                  <td className="py-2.5 pr-4">
                    <code className="text-theme-xs text-brand-600 dark:text-brand-400">
                      {l}
                    </code>
                  </td>
                  <td className="py-2.5">
                    <code className="text-theme-xs text-brand-600 dark:text-brand-400">
                      {d}
                    </code>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </DocSection>

      <DocSection
        title="Mốc gradient"
        desc="Bốn màu do thiết kế chốt, dùng làm điểm cuối của gradient. Cố ý KHÔNG nhét vào thang brand-* 12 bậc — thang đó neo vào logo và đi đều tay, còn mấy màu này lệch ra ngoài."
      >
        <div className="grid w-full grid-cols-2 gap-3 sm:grid-cols-4">
          {GRADIENT_STOPS.map((c) => (
            <div key={c.token}>
              <div
                className="h-16 w-full rounded-lg border border-gray-200 dark:border-gray-800"
                style={{ backgroundColor: c.hex }}
              />
              <p className="mt-1.5 text-theme-xs font-medium text-gray-800 dark:text-white/90">
                {c.token}
              </p>
              <p className="text-theme-xs text-gray-400">{c.hex}</p>
              <p className="mt-0.5 text-theme-xs text-gray-500 dark:text-gray-400">
                {c.use}
              </p>
            </div>
          ))}
        </div>
        <div className="mt-4 w-full rounded-xl bg-gray-50 p-4 dark:bg-white/[0.03]">
          <p className="text-theme-sm text-gray-600 dark:text-gray-400">
            <strong>Nợ kỹ thuật đã biết — và đang tăng.</strong> Giờ có{" "}
            <strong>ba</strong> màu tím nhạt gần trùng nhau:{" "}
            <code>brand-100 #eee6ff</code> · <code>brand-mist #ebe2ff</code> ·{" "}
            <code>brand-haze #f3edff</code>. Mắt thường không phân biệt nổi,
            nhưng mỗi cái lại là một giá trị thiết kế đã chốt cho một chỗ khác
            nhau.
            <br />
            <br />
            Giữ cả ba vì chúng đến từ thiết kế thật, nhưng{" "}
            <strong>
              ghi ra đây để lần sau thêm màu tím nhạt thứ tư thì dừng lại và
              hỏi: có thật sự cần không, hay dùng lại được cái đã có?
            </strong>
          </p>
        </div>
      </DocSection>

      <DocSection
        title="Gradient"
        desc="Hướng luôn là 90deg (trái → phải). Đổi hướng lung tung thì các khối cạnh nhau nhìn như ánh sáng chiếu từ hai phía khác nhau."
        code={`<div className="bg-gradient-primary">…</div>
<span className="text-gradient-secondary">Chữ đổ gradient</span>`}
      >
        <div className="w-full space-y-2">
          {GRADIENTS.map((g) => (
            <div key={g.name} className="flex flex-wrap items-center gap-4">
              <div
                className={`h-10 w-32 shrink-0 rounded-lg border border-gray-200 dark:border-gray-800 ${g.cls}`}
                style={
                  g.cls
                    ? undefined
                    : { backgroundImage: `var(${g.name})` }
                }
              />
              <code className="w-56 shrink-0 text-theme-xs text-brand-600 dark:text-brand-400">
                {g.name}
              </code>
              <code className="w-52 shrink-0 text-theme-xs text-gray-400">
                {g.stops}
              </code>
              <span className="text-theme-sm text-gray-500 dark:text-gray-400">
                {g.desc}
              </span>
            </div>
          ))}
        </div>
      </DocSection>

      <DocSection
        title="Chữ đổ gradient — và cái bẫy của nó"
        desc="Kỹ thuật background-clip: text đặt color: transparent lên chính phần tử."
      >
        <div className="w-full space-y-4">
          <div className="flex flex-wrap items-center gap-6">
            <span className="text-gradient-primary text-title-sm font-bold">
              Nút chính
            </span>
            <span className="text-gradient-secondary text-title-sm font-bold">
              Nút phụ
            </span>
          </div>

          <div className="rounded-xl border border-error-500/40 bg-error-50 p-4 dark:bg-error-500/10">
            <p className="text-theme-sm text-gray-700 dark:text-gray-300">
              <strong>Chỉ bọc ĐÚNG phần chữ, đừng bọc cả nút.</strong>{" "}
              <code>color: transparent</code> lan xuống mọi thứ bên trong —
              icon SVG ăn theo <code>currentColor</code> sẽ{" "}
              <strong>biến mất hoàn toàn</strong>. Trong{" "}
              <code>Button.tsx</code>, nhãn được bọc riêng một{" "}
              <code>&lt;span&gt;</code>, còn icon giữ màu đặc.
            </p>
          </div>

          <div className="rounded-xl border border-warning-500/40 bg-warning-50 p-4 dark:bg-warning-500/10">
            <p className="text-theme-sm text-gray-700 dark:text-gray-300">
              <strong>Chế độ tương phản ép buộc</strong> (Windows High Contrast)
              bỏ qua <code>background-image</code> nhưng vẫn giữ{" "}
              <code>-webkit-text-fill-color: transparent</code> →{" "}
              <strong>chữ tàng hình hoàn toàn</strong>. Người dùng chế độ đó
              thường là người khiếm thị. <code>globals.css</code> có sẵn khối{" "}
              <code>@media (forced-colors: active)</code> trả chữ về màu hệ
              thống — đừng xoá.
            </p>
          </div>

          <div className="rounded-xl bg-gray-50 p-4 dark:bg-white/[0.03]">
            <p className="text-theme-sm text-gray-600 dark:text-gray-400">
              <strong>Tương phản đã đo, đạt AA ở mọi điểm dọc gradient.</strong>{" "}
              Chỗ tệ nhất là đầu phải nút chính:{" "}
              <code>#bda0ff</code> trên <code>#481fa5</code> ={" "}
              <strong>4.78:1</strong>. Nút phụ thoáng hơn nhiều (10.2:1 và
              14.9:1). <strong>Đổi mốc gradient thì phải đo lại</strong> — chữ
              nhạt dần trên nền đậm dần là chỗ rất dễ tuột xuống dưới chuẩn mà
              nhìn mắt thường không ra.
            </p>
          </div>
        </div>
      </DocSection>

      <DocSection
        title="Màu trạng thái"
        desc="Đủ tương phản trên nền trắng và nền tối. Không dùng chúng làm màu trang trí."
      >
        <div className="grid w-full grid-cols-1 gap-3 sm:grid-cols-3">
          {STATUS.map((s) => (
            <div
              key={s.name}
              className="rounded-xl border border-gray-200 p-3 dark:border-gray-800"
            >
              <div
                className="h-12 w-full rounded-lg"
                style={{ backgroundColor: s.hex }}
              />
              <p className="mt-2 text-theme-sm font-medium text-gray-800 dark:text-white/90">
                {s.name}-500
              </p>
              <p className="text-theme-xs text-gray-400">{s.hex}</p>
              <p className="mt-1 text-theme-xs text-gray-500 dark:text-gray-400">
                {s.use}
              </p>
            </div>
          ))}
        </div>
      </DocSection>

      <DocSection
        title="Token semantic"
        desc="Seed đã mã hoá màu theo nghĩa từ trước: 🟣 tím = volunteer, 🔴 đỏ = severity HIGH. Tầng này chỉ đặt tên cho quy ước sẵn có."
      >
        <div className="w-full overflow-x-auto">
          <table className="w-full min-w-[560px] text-left text-theme-sm">
            <thead>
              <tr className="border-b border-gray-200 text-theme-xs uppercase text-gray-400 dark:border-gray-800">
                <th className="pb-2 pr-4 font-medium">Token</th>
                <th className="pb-2 pr-4 font-medium">Trỏ tới</th>
                <th className="pb-2 font-medium">Dùng khi nào</th>
              </tr>
            </thead>
            <tbody>
              {SEMANTIC.map((s) => (
                <tr
                  key={s.token}
                  className="border-b border-gray-100 last:border-0 dark:border-gray-800/50"
                >
                  <td className="py-2.5 pr-4">
                    <code className="rounded bg-gray-100 px-1.5 py-0.5 text-theme-xs text-brand-600 dark:bg-white/[0.06] dark:text-brand-400">
                      {s.token}
                    </code>
                  </td>
                  <td className="py-2.5 pr-4 text-gray-500 dark:text-gray-400">
                    {s.maps}
                  </td>
                  <td className="py-2.5 text-gray-600 dark:text-gray-300">
                    {s.use}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </DocSection>

      <DocSection
        title="Ngoại lệ duy nhất — màu chart"
        desc="ApexCharts nhận màu qua JS option, không đọc được CSS var."
      >
        <div className="w-full rounded-xl border border-warning-500/40 bg-warning-50 p-4 dark:bg-warning-500/10">
          <p className="text-theme-sm text-gray-700 dark:text-gray-300">
            Token buộc phải mirror ra hex literal, gom hết về{" "}
            <code className="rounded bg-white/60 px-1.5 py-0.5 text-theme-xs dark:bg-black/20">
              src/lib/chart-palette.ts
            </code>{" "}
            — một chỗ duy nhất.{" "}
            <strong>
              Sửa --color-brand-* thì phải sửa file đó theo.
            </strong>{" "}
            Đây là chỗ dễ lệch nhất của cả hệ thống.
          </p>
        </div>
      </DocSection>
    </>
  );
}
