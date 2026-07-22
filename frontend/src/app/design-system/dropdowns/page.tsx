import type { Metadata } from "next";
import { DocHeader, DocSection, PropsTable, DoDont } from "../_components/Doc";
import {
  DefaultDropdown,
  DropdownWithDivider,
  DropdownWithIcon,
  DropdownWithIconAndDivider,
} from "./DropdownDemos";

export const metadata: Metadata = {
  title: "Dropdowns · AIV Design System",
};

export default function DropdownsPage() {
  return (
    <>
      <DocHeader
        title="Dropdowns"
        intro="Danh sách hành động ẩn sau một nút. Dùng khi có nhiều hành động cùng loại mà không đáng chiếm chỗ ngoài màn hình."
        source="src/components/ui/dropdown/Dropdown.tsx · DropdownItem.tsx"
      />

      {/* ── FOUNDATION ─────────────────────────────────────────── */}
      <div className="mb-4 border-b border-gray-200 pb-2 dark:border-gray-800">
        <h2 className="text-theme-xs font-semibold uppercase tracking-wide text-brand-500">
          Foundation
        </h2>
      </div>

      <DocSection
        title="Cấu tạo"
        desc="Ba phần: nút mở (trigger), panel, và các item. Panel định vị tuyệt đối nên container bọc ngoài phải có position: relative."
      >
        <div className="w-full overflow-x-auto">
          <table className="w-full min-w-[560px] text-left text-theme-sm">
            <tbody>
              {[
                ["Panel", "rounded-xl · border-gray-200 · shadow-theme-lg · z-40"],
                ["Ruột panel", "p-2"],
                ["Item", "rounded-lg · px-3 py-2 · text-theme-sm"],
                ["Item hover", "bg-gray-100 · dark: bg-white/[0.05]"],
                ["Divider", "h-px bg-gray-200 · my-1.5"],
                ["Icon trong item", "gap-3 · text-gray-500"],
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

      <DocSection
        title="Đóng mở"
        desc="Bấm ra ngoài là đóng — Dropdown tự lắng nghe. Mũi tên xoay 180° nên nhìn là biết đang mở hay đóng."
      >
        <div className="w-full rounded-xl border border-warning-500/40 bg-warning-50 p-4 dark:bg-warning-500/10">
          <p className="text-theme-sm text-gray-700 dark:text-gray-300">
            <strong>
              Nút mở bắt buộc có class{" "}
              <code className="rounded bg-white/60 px-1 dark:bg-black/20">
                dropdown-toggle
              </code>
            </strong>
            . Dropdown dùng đúng class đó để phân biệt “bấm ra ngoài” với “bấm
            lại chính nút mở”. Thiếu nó thì bấm nút lần hai panel không đóng —
            vì hai handler đánh nhau: một cái đóng, một cái mở lại ngay.
          </p>
        </div>
      </DocSection>

      {/* ── ELEMENTS ───────────────────────────────────────────── */}
      <div className="mb-4 mt-10 border-b border-gray-200 pb-2 dark:border-gray-800">
        <h2 className="text-theme-xs font-semibold uppercase tracking-wide text-brand-500">
          Elements
        </h2>
      </div>

      <DocSection
        title="Default Dropdown"
        desc="Danh sách phẳng, không nhóm. Dùng khi các mục cùng một loại và ít hơn ~5 mục."
        code={`const [open, setOpen] = useState(false);

<div className="relative inline-block">
  <Button className="dropdown-toggle" onClick={() => setOpen(!open)}
          aria-expanded={open} aria-haspopup="menu">
    Account Menu
  </Button>
  <Dropdown isOpen={open} onClose={() => setOpen(false)} className="left-0 w-56 p-2">
    <DropdownItem onItemClick={() => setOpen(false)}>Edit Profile</DropdownItem>
  </Dropdown>
</div>`}
      >
        <div className="pb-56">
          <DefaultDropdown />
        </div>
      </DocSection>

      <DocSection
        title="Dropdown with Divider"
        desc="Đường kẻ tách các nhóm khác loại. Divider không phải trang trí — nó nói “nhóm dưới khác việc với nhóm trên”."
        code={`<Dropdown isOpen={open} onClose={close} className="left-0 w-56 p-2">
  <DropdownItem onItemClick={close}>Edit profile</DropdownItem>
  <DropdownItem onItemClick={close}>Settings</DropdownItem>

  <div className="my-1.5 h-px bg-gray-200 dark:bg-gray-700" />

  <DropdownItem onItemClick={close}>Files</DropdownItem>
</Dropdown>`}
      >
        <div className="pb-72">
          <DropdownWithDivider />
        </div>
      </DocSection>

      <DocSection
        title="Dropdown with Icon"
        desc="Icon giúp quét nhanh. Nếu đã dùng icon thì mọi item phải có — một item trống icon giữa danh sách trông như lỗi."
        code={`<DropdownItem onItemClick={close}>
  <UserCircleIcon className="text-gray-500" />
  Edit profile
</DropdownItem>`}
      >
        <div className="pb-72">
          <DropdownWithIcon />
        </div>
      </DocSection>

      <DocSection
        title="Dropdown with Icon & Divider"
        desc="Kết hợp cả hai. Hành động phá huỷ nằm cuối, tách riêng bằng divider và tô màu error."
        code={`<Divider />
<DropdownItem
  onItemClick={close}
  baseClassName={\`\${ITEM} text-error-500 hover:bg-error-50\`}
>
  <TrashBinIcon className="text-error-500" />
  Delete
</DropdownItem>`}
      >
        <div className="pb-72">
          <DropdownWithIconAndDivider />
        </div>
      </DocSection>

      <DocSection title="Props — Dropdown">
        <div className="w-full">
          <PropsTable
            rows={[
              {
                prop: "isOpen",
                type: "boolean",
                desc: "Bắt buộc — đang mở hay không. State nằm ở component cha",
              },
              {
                prop: "onClose",
                type: "() => void",
                desc: "Bắt buộc — gọi khi bấm ra ngoài",
              },
              {
                prop: "className",
                type: "string",
                desc: "Vị trí và bề rộng panel, vd “left-0 w-56 p-2”",
              },
              { prop: "children", type: "ReactNode", desc: "Các DropdownItem" },
            ]}
          />
        </div>
      </DocSection>

      <DocSection title="Props — DropdownItem">
        <div className="w-full">
          <PropsTable
            rows={[
              {
                prop: "tag",
                type: '"a" | "button"',
                def: '"button"',
                desc: 'Dùng "a" khi item là điều hướng — kèm prop to',
              },
              {
                prop: "to",
                type: "string",
                desc: 'Đích điều hướng, chỉ dùng với tag="a"',
              },
              {
                prop: "onClick",
                type: "() => void",
                desc: "Hành động của item",
              },
              {
                prop: "onItemClick",
                type: "() => void",
                desc: "Thường truyền hàm đóng dropdown",
              },
              {
                prop: "baseClassName",
                type: "string",
                desc: "Ghi đè toàn bộ class mặc định của item",
              },
            ]}
          />
        </div>
      </DocSection>

      <DocSection title="Nên / Không nên">
        <div className="w-full">
          <DoDont
            dos={[
              "Nhóm các mục cùng loại, tách nhóm bằng divider",
              "Hành động phá huỷ để cuối, tách riêng, tô màu error",
              "Nút mở có aria-expanded và aria-haspopup",
              "Bấm một item xong thì đóng dropdown — truyền onItemClick",
            ]}
            donts={[
              "Nhồi 15 mục vào một dropdown — quá ~7 thì dùng trang riêng hoặc ô tìm kiếm",
              "Trộn icon với không icon trong cùng danh sách",
              "Đặt “Delete” ngay cạnh “Support” mà không tách — kiểu gì cũng có người bấm nhầm",
              "Dùng dropdown cho hành động chính — nút chính thì phải nhìn thấy được",
            ]}
          />
        </div>
      </DocSection>
    </>
  );
}
