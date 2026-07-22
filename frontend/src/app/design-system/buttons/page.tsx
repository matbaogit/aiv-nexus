import type { Metadata } from "next";
import Button from "@/components/ui/button/Button";
import { PlusIcon, ArrowRightIcon, TrashBinIcon, CopyIcon } from "@/icons";
import { DocHeader, DocSection, PropsTable, DoDont } from "../_components/Doc";

export const metadata: Metadata = {
  title: "Buttons · AIV Design System",
};

const SIZES = [
  { size: "sm" as const, h: "40px", use: "Trong bảng, trong card chật, thanh lọc" },
  { size: "md" as const, h: "44px", use: "Mặc định — dùng cho hầu hết trường hợp" },
  { size: "lg" as const, h: "48px", use: "CTA chính của trang, form trên mobile" },
];

const VARIANTS = [
  {
    v: "primary" as const,
    use: "Hành động chính — mỗi màn hình chỉ một cái",
    emphasis: true,
  },
  { v: "secondary" as const, use: "Hành động quan trọng nhì, vẫn cần nổi" },
  { v: "outline" as const, use: "Hành động phụ, đứng cạnh primary" },
  { v: "ghost" as const, use: "Hành động nhẹ, trong toolbar hoặc card" },
  { v: "danger" as const, use: "Phá huỷ dữ liệu: xoá, huỷ. Luôn kèm xác nhận" },
];

export default function ButtonsPage() {
  return (
    <>
      <DocHeader
        title="Buttons"
        intro="Nút là chỗ người dùng ra quyết định. Thứ tự ưu tiên phải nhìn là thấy — nếu mọi nút đều nổi như nhau thì không nút nào nổi cả."
        source="src/components/ui/button/Button.tsx"
      />

      {/* ── FOUNDATION ─────────────────────────────────────────── */}
      <div className="mb-4 border-b border-gray-200 pb-2 dark:border-gray-800">
        <h2 className="text-theme-xs font-semibold uppercase tracking-wide text-brand-500">
          Foundation
        </h2>
      </div>

      <DocSection
        title="Cấu tạo"
        desc="Một nút gồm tối đa 4 phần. Chỉ nhãn là bắt buộc."
      >
        <div className="w-full">
          <div className="flex flex-wrap items-center gap-6">
            <Button startIcon={<PlusIcon />} endIcon={<ArrowRightIcon />}>
              Tạo follow-up
            </Button>
            <ul className="space-y-1 text-theme-sm text-gray-500 dark:text-gray-400">
              <li>
                <strong className="text-gray-700 dark:text-gray-300">
                  Container
                </strong>{" "}
                — nền + bo góc 8px, cao cố định theo size
              </li>
              <li>
                <strong className="text-gray-700 dark:text-gray-300">
                  startIcon
                </strong>{" "}
                — tuỳ chọn, 20px
              </li>
              <li>
                <strong className="text-gray-700 dark:text-gray-300">
                  Nhãn
                </strong>{" "}
                — bắt buộc, động từ
              </li>
              <li>
                <strong className="text-gray-700 dark:text-gray-300">
                  endIcon
                </strong>{" "}
                — tuỳ chọn, cho hành động dẫn đi tiếp
              </li>
            </ul>
          </div>
        </div>
      </DocSection>

      <DocSection
        title="Kích thước"
        desc="Cao cố định theo size, không phụ thuộc padding — nên nút, input, select đứng cạnh nhau luôn thẳng hàng."
        code={`<Button size="sm">Nhỏ</Button>
<Button size="md">Vừa</Button>
<Button size="lg">Lớn</Button>`}
      >
        <div className="w-full space-y-4">
          {SIZES.map((s) => (
            <div key={s.size} className="flex flex-wrap items-center gap-4">
              {/* w-44: đủ rộng cho nhãn ở size lg. Hẹp hơn là nhãn xuống 2 dòng,
                  và trang nói về kích thước mà nút vỡ thì còn ai tin. */}
              <div className="w-44 shrink-0">
                <Button size={s.size}>Tạo follow-up</Button>
              </div>
              <code className="w-10 text-theme-xs text-gray-400">{s.size}</code>
              <code className="w-14 text-theme-xs text-gray-400">{s.h}</code>
              <span className="text-theme-sm text-gray-500 dark:text-gray-400">
                {s.use}
              </span>
            </div>
          ))}
        </div>
      </DocSection>

      <DocSection
        title="Trạng thái"
        desc="Năm trạng thái. Hover và active có sẵn trong variant; focus dùng token --shadow-focus-ring."
      >
        <div className="w-full">
          <div className="flex flex-wrap items-end gap-6">
            <div className="text-center">
              <Button>Mặc định</Button>
              <p className="mt-2 text-theme-xs text-gray-400">default</p>
            </div>
            <div className="text-center">
              <Button className="bg-brand-600">Hover</Button>
              <p className="mt-2 text-theme-xs text-gray-400">hover</p>
            </div>
            <div className="text-center">
              <Button className="shadow-focus-ring">Focus</Button>
              <p className="mt-2 text-theme-xs text-gray-400">focus-visible</p>
            </div>
            <div className="text-center">
              <Button loading>Đang lưu</Button>
              <p className="mt-2 text-theme-xs text-gray-400">loading</p>
            </div>
            <div className="text-center">
              <Button disabled>Không dùng được</Button>
              <p className="mt-2 text-theme-xs text-gray-400">disabled</p>
            </div>
          </div>

          <div className="mt-5 rounded-xl bg-gray-50 p-4 dark:bg-white/[0.03]">
            <p className="text-theme-sm text-gray-600 dark:text-gray-400">
              <strong>Vì sao là focus-visible chứ không phải focus</strong>: bấm
              chuột mà hiện vòng focus thì trông như lỗi, nên nhiều nơi tắt hẳn
              outline — và thế là người dùng bàn phím mất dấu hoàn toàn.{" "}
              <code>focus-visible</code> giữ được cả hai: chuột thì không hiện,
              bàn phím thì hiện.
            </p>
          </div>
        </div>
      </DocSection>

      <DocSection
        title="Token đang dùng"
        desc="Nút không hardcode màu nào. Đổi brand ở globals.css là nút đổi theo."
      >
        <div className="w-full overflow-x-auto">
          <table className="w-full min-w-[520px] text-left text-theme-sm">
            <tbody>
              {[
                ["Nền primary", "--gradient-primary (brand-500 → brand-800)"],
                ["Chữ primary", "--gradient-primary-text (#fff → brand-glow)"],
                ["Viền primary", "border-brand-400 (#8e62ef)"],
                ["Nền secondary", "--gradient-secondary (#fff → brand-mist)"],
                ["Chữ secondary", "--gradient-secondary-text (brand-deep → brand-abyss)"],
                ["Nền danger", "bg-error-500 → hover error-600"],
                ["Vòng focus", "--shadow-focus-ring (rgba của brand-500)"],
                ["Bo góc", "rounded-lg (8px)"],
                ["Chữ", "text-theme-sm · font-medium"],
              ].map(([k, v]) => (
                <tr
                  key={k}
                  className="border-b border-gray-100 last:border-0 dark:border-gray-800/60"
                >
                  <td className="py-2.5 pr-6 text-gray-500 dark:text-gray-400">
                    {k}
                  </td>
                  <td className="py-2.5">
                    <code className="text-theme-xs text-brand-600 dark:text-brand-400">
                      {v}
                    </code>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </DocSection>

      {/* ── ELEMENTS ───────────────────────────────────────────── */}
      <div className="mb-4 mt-10 border-b border-gray-200 pb-2 dark:border-gray-800">
        <h2 className="text-theme-xs font-semibold uppercase tracking-wide text-brand-500">
          Elements
        </h2>
      </div>

      <DocSection
        title="Gradient của primary & secondary"
        desc="Hai màu nút chủ lực. Cả nền lẫn chữ đều đổ gradient 90deg."
      >
        <div className="w-full space-y-4">
          <div className="flex flex-wrap items-center gap-4">
            <Button size="lg">Button</Button>
            <Button size="lg" variant="secondary">
              Button
            </Button>
          </div>
          <div className="rounded-xl border border-error-500/40 bg-error-50 p-4 dark:bg-error-500/10">
            <p className="text-theme-sm text-gray-700 dark:text-gray-300">
              <strong>Icon KHÔNG đổ gradient được.</strong> Kỹ thuật{" "}
              <code>background-clip: text</code> đặt{" "}
              <code>color: transparent</code>, mà icon SVG ăn theo{" "}
              <code>currentColor</code> → nó tàng hình. Nên trong{" "}
              <code>Button.tsx</code> chỉ <strong>nhãn</strong> được bọc gradient,
              còn icon và spinner giữ màu đặc. Bấm thử nút có icon bên dưới —
              icon vẫn hiện.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <Button startIcon={<PlusIcon />}>Có icon</Button>
            <Button variant="secondary" startIcon={<PlusIcon />}>
              Có icon
            </Button>
            <Button loading>Đang lưu</Button>
            <Button variant="secondary" loading>
              Đang lưu
            </Button>
          </div>
        </div>
      </DocSection>

      <DocSection
        title="Variant"
        desc="Năm biến thể, xếp theo độ nổi giảm dần. Chọn theo mức quan trọng của hành động, không chọn theo màu bạn thích."
        code={`<Button variant="primary">Xác nhận ghi</Button>
<Button variant="secondary">Xem bằng chứng</Button>
<Button variant="outline">Huỷ</Button>
<Button variant="ghost">Bỏ qua</Button>
<Button variant="danger">Xoá</Button>`}
      >
        <div className="w-full space-y-3">
          {VARIANTS.map((x) => (
            <div key={x.v} className="flex flex-wrap items-center gap-4">
              <div className="w-40 shrink-0">
                <Button variant={x.v}>
                  {x.v === "danger" ? "Xoá" : "Hành động"}
                </Button>
              </div>
              <code className="w-20 text-theme-xs text-gray-400">{x.v}</code>
              <span
                className={
                  x.emphasis
                    ? "text-theme-sm font-medium text-gray-700 dark:text-gray-300"
                    : "text-theme-sm text-gray-500 dark:text-gray-400"
                }
              >
                {x.use}
              </span>
            </div>
          ))}
        </div>
      </DocSection>

      <DocSection
        title="Có icon"
        desc="Icon làm rõ nghĩa, không thay nhãn. startIcon cho hành động tại chỗ, endIcon cho hành động dẫn đi tiếp."
        code={`<Button startIcon={<PlusIcon />}>Thêm task</Button>
<Button endIcon={<ArrowRightIcon />} variant="outline">Xem Pulse</Button>
<Button iconOnly startIcon={<CopyIcon />} aria-label="Sao chép" variant="ghost" />`}
      >
        <Button startIcon={<PlusIcon />}>Thêm task</Button>
        <Button endIcon={<ArrowRightIcon />} variant="outline">
          Xem Pulse
        </Button>
        <Button variant="danger" startIcon={<TrashBinIcon />}>
          Xoá nguồn
        </Button>
        <Button
          iconOnly
          startIcon={<CopyIcon />}
          aria-label="Sao chép"
          variant="ghost"
        />
        <span className="text-theme-xs text-gray-400">
          ← nút icon-only, bắt buộc có aria-label
        </span>
      </DocSection>

      <DocSection
        title="Loading"
        desc="Tự khoá nút và báo aria-busy — chặn double-submit mà không cần code thêm ở chỗ gọi."
        code={`<Button loading>Đang lưu</Button>`}
      >
        <Button loading>Đang lưu</Button>
        <Button loading variant="outline">
          Đang tách
        </Button>
        <Button loading variant="danger">
          Đang xoá
        </Button>
      </DocSection>

      <DocSection
        title="Full width"
        desc="Chiếm hết chiều ngang container. Dùng cho form hẹp và mobile."
        code={`<Button fullWidth>Xác nhận ghi vào dữ liệu tổ chức</Button>`}
      >
        <div className="w-full max-w-sm">
          <Button fullWidth>Xác nhận ghi</Button>
        </div>
      </DocSection>

      <DocSection title="Props">
        <div className="w-full">
          <PropsTable
            rows={[
              {
                prop: "variant",
                type: '"primary" | "secondary" | "outline" | "ghost" | "danger"',
                def: '"primary"',
                desc: "Mức độ nổi của hành động",
              },
              {
                prop: "size",
                type: '"sm" | "md" | "lg"',
                def: '"md"',
                desc: "Chiều cao nút",
              },
              {
                prop: "type",
                type: '"button" | "submit" | "reset"',
                def: '"button"',
                desc: "Mặc định button — cố ý, xem cảnh báo bên dưới",
              },
              {
                prop: "loading",
                type: "boolean",
                def: "false",
                desc: "Hiện spinner, tự khoá nút, đặt aria-busy",
              },
              {
                prop: "disabled",
                type: "boolean",
                def: "false",
                desc: "Khoá nút",
              },
              {
                prop: "fullWidth",
                type: "boolean",
                def: "false",
                desc: "Chiếm hết chiều ngang",
              },
              {
                prop: "iconOnly",
                type: "boolean",
                def: "false",
                desc: "Nút vuông chỉ có icon — bắt buộc kèm aria-label",
              },
              {
                prop: "startIcon / endIcon",
                type: "ReactNode",
                desc: "Icon trước / sau nhãn",
              },
            ]}
          />
          <div className="mt-4 rounded-xl border border-warning-500/40 bg-warning-50 p-4 dark:bg-warning-500/10">
            <p className="text-theme-sm text-gray-700 dark:text-gray-300">
              <strong>⚠ Vì sao mặc định `type=&quot;button&quot;`</strong>: mặc
              định của HTML là <code>submit</code>. Một nút phụ như “Xem bằng
              chứng” đặt trong <code>&lt;form&gt;</code> sẽ submit cả form khi
              bấm — lỗi rất khó lần ra vì trông chẳng liên quan gì. Muốn submit
              thì khai rõ <code>type=&quot;submit&quot;</code>.
            </p>
          </div>
        </div>
      </DocSection>

      <DocSection title="Nên / Không nên">
        <div className="w-full">
          <DoDont
            dos={[
              "Mỗi màn hình đúng một nút primary — nó là câu trả lời cho “giờ tôi làm gì”",
              "Nhãn bắt đầu bằng động từ: “Tạo follow-up”, không phải “Follow-up”",
              "Hành động phá huỷ dùng danger + hộp xác nhận",
              "Nút icon-only luôn có aria-label",
            ]}
            donts={[
              "Ba nút primary cạnh nhau — không còn gì là chính",
              "Nhãn mơ hồ: “OK”, “Gửi”, “Submit”",
              "Dùng danger cho hành động không phá huỷ, chỉ vì muốn nó nổi",
              "Tự chế nút bằng thẻ <div> — mất focus, mất bàn phím, mất screen reader",
            ]}
          />
        </div>
      </DocSection>
    </>
  );
}
