import type { Metadata } from "next";
import { DocHeader, DocSection, PropsTable, DoDont } from "../_components/Doc";
import {
  InputDemo,
  StatesDemo,
  SelectDemo,
  TextAreaDemo,
  GroupInputDemo,
  CheckboxDemo,
  RadioDemo,
  SwitchDemo,
  FileDemo,
  DropzoneDemo,
  FullFormDemo,
} from "./FormDemos";

export const metadata: Metadata = {
  title: "Forms · AIV Design System",
};

export default function FormsPage() {
  return (
    <>
      <DocHeader
        title="Forms"
        intro="Ô nhập là chỗ người dùng đưa dữ liệu vào hệ thống. Nhãn rõ, lỗi nói được cách sửa, và bàn phím phải đi hết được form."
        source="src/components/form/"
      />

      {/* ── FOUNDATION ─────────────────────────────────────────── */}
      <div className="mb-4 border-b border-gray-200 pb-2 dark:border-gray-800">
        <h2 className="text-theme-xs font-semibold uppercase tracking-wide text-brand-500">
          Foundation
        </h2>
      </div>

      <DocSection
        title="Cấu tạo"
        desc="Cao 44px — bằng đúng Button size md, nên input và nút đứng cạnh nhau luôn thẳng hàng."
      >
        <div className="w-full overflow-x-auto">
          <table className="w-full min-w-[560px] text-left text-theme-sm">
            <tbody>
              {[
                ["Chiều cao", "h-11 (44px) — khớp Button md"],
                ["Bo góc", "rounded-lg (8px)"],
                ["Viền", "border-gray-300 · dark: border-gray-700"],
                ["Focus", "border-brand-300 + shadow-focus-ring"],
                ["Lỗi", "border-error-500 + hint đỏ"],
                ["Hợp lệ", "border-success-500 + hint xanh"],
                ["Nhãn", "Label — mb-1.5 · text-sm · font-medium"],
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
        title="Nhãn phải nối được với ô nhập"
        desc="Label htmlFor + Input id — cùng một giá trị."
      >
        <div className="w-full rounded-xl bg-gray-50 p-4 dark:bg-white/[0.03]">
          <p className="text-theme-sm text-gray-600 dark:text-gray-400">
            Thiếu cặp <code>htmlFor</code>/<code>id</code> thì{" "}
            <strong>bấm vào nhãn không focus vào ô</strong>, và screen reader đọc
            ra một ô nhập <strong>không tên</strong> — người dùng không biết đang
            điền gì. Placeholder <strong>không thay được nhãn</strong>: nó biến
            mất ngay khi gõ chữ đầu tiên, đúng lúc người ta cần nhớ nhất.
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
        title="Input"
        desc="text · number · email · password · date · time. Date và time dùng ô gốc của trình duyệt — không kéo thêm lib, và có sẵn lịch tiếng Việt của hệ điều hành."
        code={`<Label htmlFor="task">Tên task</Label>
<Input id="task" placeholder="Thiết kế poster" />
<Input id="due" type="date" />`}
      >
        <InputDemo />
      </DocSection>

      <DocSection
        title="Trạng thái"
        desc="error và success đổi cả viền lẫn màu hint. hint là chỗ nói CÁCH SỬA, không phải chỗ mắng."
        code={`<Input error hint="Email không hợp lệ." />
<Input success hint="Email hợp lệ." />
<Input disabled />`}
      >
        <StatesDemo />
      </DocSection>

      <DocSection
        title="Select & MultiSelect"
        desc="Select cho một lựa chọn, MultiSelect cho nhiều. Quá ~7 lựa chọn thì cân nhắc ô có tìm kiếm."
        code={`<Select options={TEAMS} placeholder="Chọn team" onChange={setTeam} />
<MultiSelect label="Team bị ảnh hưởng" options={...} defaultSelected={["marketing"]} />`}
      >
        <SelectDemo />
      </DocSection>

      <DocSection
        title="Textarea"
        desc="Cho nội dung dài. PasteBox ở Inbox dùng chính component này."
        code={`<TextArea rows={4} placeholder="Dán update..." value={v} onChange={setV} />
<TextArea rows={4} error hint="Nội dung không được để trống." />`}
      >
        <TextAreaDemo />
      </DocSection>

      <DocSection
        title="Input group"
        desc="Icon, mã vùng, hay nút phụ gắn liền ô nhập. Nhớ chừa padding (pl-11 / pr-24) để chữ không đè lên."
        code={`<div className="relative">
  <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2">
    <EnvelopeIcon />
  </span>
  <Input placeholder="ngoc@aiv.org" className="pl-11" />
</div>`}
      >
        <GroupInputDemo />
      </DocSection>

      <DocSection
        title="Checkbox"
        desc="Cho lựa chọn bật/tắt độc lập. Nhiều checkbox = chọn được nhiều cái cùng lúc."
        code={`<Checkbox label="Đồng ý" checked={v} onChange={setV} />`}
      >
        <CheckboxDemo />
      </DocSection>

      <DocSection
        title="Radio"
        desc="Chọn MỘT trong nhiều. Cùng name = cùng một nhóm — sai name thì chọn được nhiều cái, và đó là bug."
        code={`<Radio id="r1" name="role" value="staff" label="Staff"
  checked={v === "staff"} onChange={setV} />`}
      >
        <RadioDemo />
      </DocSection>

      <DocSection
        title="Switch"
        desc="Bật/tắt có hiệu lực NGAY, không cần bấm Lưu. Cần bấm Lưu mới ăn thì dùng Checkbox."
        code={`<Switch label="Nhận thông báo" defaultChecked />
<Switch label="Trung tính" color="gray" />`}
      >
        <SwitchDemo />
      </DocSection>

      <DocSection
        title="File input"
        desc="Ô chọn file gốc, đã style lại."
        code={`<FileInput onChange={handleFile} />`}
      >
        <FileDemo />
      </DocSection>

      <DocSection
        title="Dropzone"
        desc="Kéo-thả file. Viết bằng drag & drop API gốc — không dùng react-dropzone."
        code={`<Dropzone
  accept="image/png,image/jpeg"
  multiple
  maxSize={2 * 1024 * 1024}
  hint="PNG, JPG — tối đa 2MB"
  onFiles={(files) => …}
/>`}
      >
        <div className="w-full space-y-4">
          <DropzoneDemo />
          <div className="rounded-xl border border-warning-500/40 bg-warning-50 p-4 dark:bg-warning-500/10">
            <p className="text-theme-sm text-gray-700 dark:text-gray-300">
              <strong>Kéo-thả không dùng được bằng bàn phím.</strong> Nên bên
              trong Dropzone luôn có một <code>&lt;input type=&quot;file&quot;&gt;</code>{" "}
              thật (ẩn bằng <code>sr-only</code>, không phải{" "}
              <code>display:none</code> — ẩn hẳn là mất focus). Vùng kéo chỉ là
              lối tắt cho người dùng chuột; chỉ có mỗi nó thì người dùng bàn
              phím không upload được gì.
            </p>
          </div>
        </div>
      </DocSection>

      <DocSection
        title="Form hoàn chỉnh"
        desc="Ghép lại. Thử submit — nút Lưu chỉ mở khi đã tích xác nhận."
        code={`<form onSubmit={handleSubmit}>
  …
  {/* type="submit" khai RÕ — Button mặc định là "button" */}
  <Button type="submit">Lưu thay đổi</Button>
  <Button type="button" variant="outline">Huỷ</Button>
</form>`}
      >
        <FullFormDemo />
      </DocSection>

      <DocSection title="Props — Input">
        <div className="w-full">
          <PropsTable
            rows={[
              {
                prop: "type",
                type: '"text" | "number" | "email" | "password" | "date" | "time"',
                def: '"text"',
                desc: "Loại dữ liệu",
              },
              { prop: "id / name", type: "string", desc: "id phải khớp Label htmlFor" },
              { prop: "placeholder", type: "string", desc: "Gợi ý — KHÔNG thay được nhãn" },
              { prop: "error", type: "boolean", def: "false", desc: "Viền đỏ + hint đỏ" },
              { prop: "success", type: "boolean", def: "false", desc: "Viền xanh + hint xanh" },
              { prop: "disabled", type: "boolean", def: "false", desc: "Khoá ô" },
              { prop: "hint", type: "string", desc: "Dòng chú thích dưới ô — nói cách sửa" },
              { prop: "min / max / step", type: "string | number", desc: "Cho type number/date" },
            ]}
          />
        </div>
      </DocSection>

      <DocSection title="Chưa có">
        <div className="w-full rounded-xl bg-gray-50 p-4 dark:bg-white/[0.03]">
          <p className="text-theme-sm text-gray-600 dark:text-gray-400">
            <strong>Date picker tự vẽ</strong> — bản gốc dùng flatpickr, nằm
            trong nhóm lib đã cắt. Hiện dùng <code>type=&quot;date&quot;</code>{" "}
            gốc của trình duyệt: không thêm KB nào, có sẵn lịch tiếng Việt của hệ
            điều hành, và bàn phím dùng được ngay.{" "}
            <strong>
              Chỉ nên tự vẽ lịch khi cần thứ ô gốc không làm được
            </strong>{" "}
            — chọn khoảng ngày, hoặc chặn ngày cụ thể. Chưa cần thì đừng.
          </p>
        </div>
      </DocSection>

      <DocSection title="Nên / Không nên">
        <div className="w-full">
          <DoDont
            dos={[
              "Mọi ô nhập có Label, nối bằng htmlFor/id",
              "hint khi lỗi phải nói CÁCH SỬA: “Email thiếu @”, không phải “Sai”",
              "Radio cùng nhóm phải cùng name",
              "Nút submit khai rõ type=\"submit\"",
              "Ô ngày dùng type=\"date\" gốc trước khi nghĩ tới lịch tự vẽ",
            ]}
            donts={[
              "Dùng placeholder thay nhãn — gõ chữ đầu là nhãn biến mất",
              "Đánh dấu lỗi bằng mỗi màu đỏ — người mù màu không thấy, phải có hint",
              "Switch cho thứ phải bấm Lưu mới ăn — đó là Checkbox",
              "Ẩn input file bằng display:none — mất focus bàn phím",
            ]}
          />
        </div>
      </DocSection>
    </>
  );
}
