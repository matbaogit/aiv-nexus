import type { Metadata } from "next";
import { DocHeader, DocSection, PropsTable, DoDont } from "../_components/Doc";
import {
  BasicDemo,
  DangerDemo,
  FormDemo,
  ForceChoiceDemo,
} from "./ModalDemos";

export const metadata: Metadata = {
  title: "Modals · AIV Design System",
};

export default function ModalsPage() {
  return (
    <>
      <DocHeader
        title="Modals"
        intro="Hộp thoại cắt ngang mọi thứ để hỏi một câu. Vì nó chặn cả trang nên chỉ dùng khi câu hỏi thật sự không hoãn được."
        source="src/components/ui/modal/index.tsx"
      />

      {/* ── FOUNDATION ─────────────────────────────────────────── */}
      <div className="mb-4 border-b border-gray-200 pb-2 dark:border-gray-800">
        <h2 className="text-theme-xs font-semibold uppercase tracking-wide text-brand-500">
          Foundation
        </h2>
      </div>

      <DocSection
        title="Phần khó không nằm ở giao diện"
        desc="Một div nổi lên có nền mờ thì ai cũng vẽ được. Modal đúng nghĩa nằm ở bốn thứ dưới đây — thiếu một là hỏng."
      >
        <div className="w-full space-y-3">
          <div className="rounded-xl border border-error-500/40 bg-error-50 p-4 dark:bg-error-500/10">
            <p className="text-theme-sm text-gray-700 dark:text-gray-300">
              Bản đầu của component này <strong>thiếu cả bốn</strong>. Nó trông
              đúng y như bây giờ, và vẫn hỏng:
            </p>
            <ul className="mt-2 space-y-1.5 text-theme-sm text-gray-600 dark:text-gray-400">
              <li>
                <strong>Nhốt focus</strong> — không có thì Tab chạy thẳng ra
                trang phía sau. Người dùng bàn phím đang “ở trong” hộp thoại mà
                focus lại nằm ở sidebar, không hiểu mình đang ở đâu.
              </li>
              <li>
                <strong>
                  <code>role=&quot;dialog&quot;</code> +{" "}
                  <code>aria-modal</code>
                </strong>{" "}
                — không có thì screen reader vẫn đọc cả trang nền như thường,
                không biết có hộp thoại nào đang mở.
              </li>
              <li>
                <strong>Đưa focus vào lúc mở</strong> — không có thì bấm nút
                xong focus vẫn ở nút cũ, phải Tab một vòng mới tới hộp thoại.
              </li>
              <li>
                <strong>Trả focus về lúc đóng</strong> — không có thì focus rơi
                về <code>&lt;body&gt;</code>, phải Tab lại từ đầu trang.
              </li>
            </ul>
          </div>
        </div>
      </DocSection>

      <DocSection
        title="Thứ tự nút quyết định độ an toàn"
        desc="Modal đưa focus vào phần tử đầu tiên. Nên thứ tự nút trong footer không phải chuyện thẩm mỹ."
      >
        <div className="w-full rounded-xl bg-gray-50 p-4 dark:bg-white/[0.03]">
          <p className="text-theme-sm text-gray-600 dark:text-gray-400">
            Đặt <strong>“Thôi” trước, “Xoá” sau</strong>. Focus rơi vào “Thôi”,
            nên người dùng lỡ tay Enter thì <strong>không mất gì</strong>. Đảo
            lại thì một phím Enter vô ý là xoá sạch — và hộp thoại xác nhận sinh
            ra chính là để chặn chuyện đó.
          </p>
        </div>
      </DocSection>

      <DocSection title="Token đang dùng">
        <div className="w-full overflow-x-auto">
          <table className="w-full min-w-[520px] text-left text-theme-sm">
            <tbody>
              {[
                ["Panel", "rounded-2xl · bg-white · shadow-theme-xl · max-w-lg"],
                ["Nền mờ", "bg-gray-900/40 · backdrop-blur-[2px]"],
                ["Tiêu đề", "text-lg · font-semibold"],
                ["Chân", "border-t · justify-end · gap-3"],
                ["Lớp", "z-99999 — trên cả header sticky"],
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
        title="Cơ bản"
        desc="Thử bấm mở rồi Tab vài lần — focus không ra khỏi hộp thoại. Escape đóng và focus quay về đúng nút vừa bấm."
        code={`const [open, setOpen] = useState(false);

<Modal
  isOpen={open}
  onClose={() => setOpen(false)}
  title="Xác nhận thao tác"
  description="Mô tả ngắn nói rõ chuyện gì sắp xảy ra."
  footer={
    <>
      <Button variant="outline" onClick={() => setOpen(false)}>Thôi</Button>
      <Button onClick={handleOk}>Đồng ý</Button>
    </>
  }
/>`}
      >
        <BasicDemo />
      </DocSection>

      <DocSection
        title="Hành động phá huỷ"
        desc="Đang chạy thật ở surface 1 — nút “Làm lại” gọi demo.reset, xoá sạch thao tác đã duyệt."
        code={`<Modal
  title="Làm lại từ đầu?"
  description="Mọi thao tác đã duyệt sẽ bị xoá…"
  footer={
    <>
      <Button variant="outline" onClick={close}>Thôi</Button>
      <Button variant="danger" onClick={doReset}>Xoá và làm lại</Button>
    </>
  }
/>`}
      >
        <DangerDemo />
      </DocSection>

      <DocSection
        title="Có ô nhập"
        desc="Modal nhận children cho phần thân. Ô nhập đầu tiên sẽ được focus tự động."
      >
        <FormDemo />
      </DocSection>

      <DocSection
        title="Buộc phải chọn"
        desc="forceChoice tắt Escape và bấm nền. Dùng RẤT dè dặt."
        code={`<Modal forceChoice title="Hai nguồn nói khác nhau" … />`}
      >
        <div className="w-full space-y-4">
          <ForceChoiceDemo />
          <div className="rounded-xl border border-warning-500/40 bg-warning-50 p-4 dark:bg-warning-500/10">
            <p className="text-theme-sm text-gray-700 dark:text-gray-300">
              <strong>Mặc định người dùng phải luôn thoát ra được.</strong>{" "}
              <code>forceChoice</code> lấy mất lối thoát đó, nên chỉ dùng khi
              “để sau” thật sự không phải một lựa chọn hợp lệ. Nút ✕ cũng tự ẩn
              — có nút đóng mà bấm không đóng thì còn tệ hơn là không có.
            </p>
          </div>
        </div>
      </DocSection>

      <DocSection title="Props">
        <div className="w-full">
          <PropsTable
            rows={[
              { prop: "isOpen", type: "boolean", desc: "Bắt buộc — state nằm ở component cha" },
              { prop: "onClose", type: "() => void", desc: "Bắt buộc — gọi khi Escape / bấm nền / bấm ✕" },
              {
                prop: "title",
                type: "string",
                desc: "Bắt buộc — screen reader đọc cái này khi hộp thoại mở",
              },
              { prop: "description", type: "string", desc: "Mô tả dưới tiêu đề" },
              { prop: "children", type: "ReactNode", desc: "Phần thân — ô nhập, nội dung" },
              { prop: "footer", type: "ReactNode", desc: "Hàng nút. Thứ tự: an toàn trước, nguy hiểm sau" },
              {
                prop: "forceChoice",
                type: "boolean",
                def: "false",
                desc: "Tắt Escape + bấm nền + nút ✕. Dùng rất dè dặt",
              },
              {
                prop: "showCloseButton",
                type: "boolean",
                def: "true",
                desc: "Hiện nút ✕ ở góc",
              },
            ]}
          />
        </div>
      </DocSection>

      <DocSection title="Modal khác gì Alert">
        <div className="w-full rounded-xl bg-gray-50 p-4 dark:bg-white/[0.03]">
          <p className="text-theme-sm text-gray-600 dark:text-gray-400">
            <strong className="text-gray-800 dark:text-gray-200">Modal</strong>{" "}
            chặn cả trang để <strong>hỏi</strong> — người dùng buộc phải trả lời
            mới đi tiếp được.{" "}
            <strong className="text-gray-800 dark:text-gray-200">Alert</strong>{" "}
            nằm trong luồng để <strong>báo</strong> — đọc rồi làm tiếp cũng
            được. Không chắc dùng cái nào thì hỏi: “bắt người ta dừng lại có
            đáng không?”. Đa số là không, và khi đó dùng Alert.
          </p>
        </div>
      </DocSection>

      <DocSection title="Nên / Không nên">
        <div className="w-full">
          <DoDont
            dos={[
              "Chỉ dùng khi câu hỏi thật sự không hoãn được",
              "Nút an toàn đứng trước — focus rơi vào nó, lỡ Enter không mất gì",
              "title nói rõ hậu quả: “Làm lại từ đầu?”, không phải “Xác nhận”",
              "description liệt kê đúng thứ sẽ mất, và thứ sẽ được giữ",
            ]}
            donts={[
              "Modal để báo tin — đó là việc của Alert",
              "Modal chồng modal — người dùng lạc ngay",
              "Nhồi cả form dài vào modal — cái đó cần một trang",
              "forceChoice cho hộp thoại thường — luôn phải có lối thoát",
            ]}
          />
        </div>
      </DocSection>
    </>
  );
}
