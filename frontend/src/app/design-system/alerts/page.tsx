import type { Metadata } from "next";
import Alert from "@/components/ui/alert/Alert";
import { DocHeader, DocSection, PropsTable, DoDont } from "../_components/Doc";
import { DismissibleDemo, ActionsDemo } from "./AlertDemos";

export const metadata: Metadata = {
  title: "Alerts · AIV Design System",
};

export default function AlertsPage() {
  return (
    <>
      <DocHeader
        title="Alerts"
        intro="Thông báo trong luồng trang. Alert phải nói được điều gì vừa xảy ra và người dùng cần làm gì tiếp."
        source="src/components/ui/alert/Alert.tsx"
      />

      {/* ── FOUNDATION ─────────────────────────────────────────── */}
      <div className="mb-4 border-b border-gray-200 pb-2 dark:border-gray-800">
        <h2 className="text-theme-xs font-semibold uppercase tracking-wide text-brand-500">
          Foundation
        </h2>
      </div>

      <DocSection
        title="Cấu tạo"
        desc="Nền trắng, gradient phớt từ trái rồi tan đi, huy hiệu tròn đặc màu. Mức nghiêm trọng đọc được ngay mà chữ vẫn dễ đọc."
      >
        <div className="w-full overflow-x-auto">
          <table className="w-full min-w-[560px] text-left text-theme-sm">
            <tbody>
              {[
                ["Container", "rounded-2xl · bg-white · ring-1 · shadow-theme-xs"],
                ["Gradient", "bg-gradient-to-r from-{variant}-50 to-transparent"],
                ["Huy hiệu", "h-6 w-6 · rounded-full · nền đặc · glyph trắng"],
                ["Tiêu đề", "text-base · font-semibold · gray-800"],
                ["Mô tả", "text-theme-sm · gray-500"],
                ["Nút đóng", "h-8 w-8 · ghost · aria-label bắt buộc"],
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
        title="Vì sao gradient phớt, không tô kín"
        desc="Bản cũ tô nguyên khối bg-{variant}-50 và viền đặc màu."
      >
        <div className="w-full space-y-4">
          <div className="rounded-xl border border-error-500 bg-error-50 p-4 dark:border-error-500/30 dark:bg-error-500/15">
            <p className="text-theme-sm font-medium text-gray-800 dark:text-white/90">
              Bản cũ — tô kín
            </p>
            <p className="mt-1 text-theme-sm text-gray-600 dark:text-gray-400">
              Cả khối là một mảng màu. Xếp 2–3 cái cạnh nhau là trang thành sặc
              sỡ, và chữ trên nền màu luôn khó đọc hơn trên nền trắng.
            </p>
          </div>
          <Alert
            variant="error"
            title="Bản mới — gradient phớt"
            description="Màu đủ để mắt bắt được mức nghiêm trọng ở mép trái, rồi tan vào nền trắng nơi có chữ. Đọc dễ hơn mà vẫn nhận ra ngay."
          />
        </div>
      </DocSection>

      <DocSection
        title="Ngữ nghĩa cho screen reader"
        desc="Không phải alert nào cũng đáng cắt ngang người đang dùng."
      >
        <div className="w-full rounded-xl bg-gray-50 p-4 dark:bg-white/[0.03]">
          <p className="text-theme-sm text-gray-600 dark:text-gray-400">
            <code>variant=&quot;error&quot;</code> render{" "}
            <code>role=&quot;alert&quot;</code> — screen reader đọc chen ngang
            ngay. Các variant còn lại dùng <code>role=&quot;status&quot;</code> —
            đọc khi người dùng rảnh.{" "}
            <strong>
              Đặt sai thì hoặc là quấy rối người dùng bằng tin vặt, hoặc là họ
              không bao giờ biết có lỗi.
            </strong>{" "}
            Component tự chọn theo variant nên chỗ gọi không phải nghĩ.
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
        title="Variant"
        desc="Bốn loại. Chọn theo mức nghiêm trọng thật, không chọn theo màu muốn dùng."
        code={`<Alert variant="error" title="..." description="..." />`}
      >
        <div className="w-full space-y-4">
          <Alert
            variant="success"
            title="Đã ghi vào dữ liệu tổ chức"
            description="3 item đã được xác nhận và ghi kèm audit log."
          />
          <Alert
            variant="info"
            title="Rule engine vừa chạy"
            description="Quét 18 task trên 4 team, phát hiện 1 alert mới."
          />
          <Alert
            variant="warning"
            title="Confidence thấp"
            description="AI không chắc về item này — cần người xem lại trước khi xác nhận."
          />
          <Alert
            variant="error"
            title="Thiết kế poster đang chặn 3 team"
            description="Im lặng 3 ngày, còn 2 ngày tới hạn. Rule 1 + Rule 2 → severity HIGH."
          />
        </div>
      </DocSection>

      <DocSection
        title="Chỉ tiêu đề"
        desc="Bỏ description đi. Tin đơn giản thì một dòng là đủ — không cần cố viết thêm cho đầy."
        code={`<Alert variant="success" title="Đã lưu" />`}
      >
        <div className="w-full space-y-3">
          <Alert variant="success" title="Đã lưu" />
          <Alert variant="info" title="Đang xử lý yêu cầu của bạn" />
        </div>
      </DocSection>

      <DocSection
        title="Đóng được"
        desc="Có onClose thì hiện nút ✕. Không có thì alert không đóng được — dùng cho thứ người dùng buộc phải xử lý."
        code={`const [open, setOpen] = useState(true);

{open && (
  <Alert variant="success" title="Đã lưu" onClose={() => setOpen(false)} />
)}`}
      >
        <DismissibleDemo />
      </DocSection>

      <DocSection
        title="Có hành động"
        desc="Tối đa 2–3 hành động, một cái primary. Nhiều hơn thì đây không còn là alert mà là một form."
        code={`<Alert
  variant="error"
  title="Không tách được update"
  description="Gọi AI thất bại. Kiểm tra kết nối rồi thử lại."
  actions={[
    { label: "Thử lại", primary: true, onClick: retry },
    { label: "Bỏ qua", onClick: dismiss },
  ]}
  onClose={close}
/>`}
      >
        <ActionsDemo />
      </DocSection>

      <DocSection
        title="Có link"
        desc="Dẫn tới chỗ xử lý được vấn đề, không dẫn tới trang chung chung."
        code={`actions={[{ label: "Xem Operations Pulse", href: "/pulse", primary: true }]}`}
      >
        <div className="w-full">
          <Alert
            variant="error"
            title="Thiết kế poster đang chặn 3 team"
            description="Im lặng 3 ngày, còn 2 ngày tới hạn."
            actions={[
              { label: "Xem Operations Pulse", href: "/pulse", primary: true },
            ]}
          />
        </div>
      </DocSection>

      <DocSection title="Props">
        <div className="w-full">
          <PropsTable
            rows={[
              {
                prop: "variant",
                type: '"success" | "info" | "warning" | "error"',
                desc: "Bắt buộc — quyết định cả màu lẫn role a11y",
              },
              {
                prop: "title",
                type: "string",
                desc: "Bắt buộc — chuyện gì vừa xảy ra",
              },
              {
                prop: "description",
                type: "ReactNode",
                desc: "Chi tiết + cần làm gì. Bỏ trống được",
              },
              {
                prop: "onClose",
                type: "() => void",
                desc: "Có thì hiện nút ✕. Không có thì alert không đóng được",
              },
              {
                prop: "actions",
                type: "AlertAction[]",
                desc: "{ label, onClick?, href?, primary? } — tối đa 2–3",
              },
            ]}
          />
        </div>
      </DocSection>

      <DocSection title="Alert khác gì Notification">
        <div className="w-full rounded-xl bg-gray-50 p-4 dark:bg-white/[0.03]">
          <p className="text-theme-sm text-gray-600 dark:text-gray-400">
            <strong className="text-gray-800 dark:text-gray-200">Alert</strong>{" "}
            nằm trong luồng trang, gắn với thứ người dùng đang nhìn.{" "}
            <strong className="text-gray-800 dark:text-gray-200">
              Notification
            </strong>{" "}
            (chuông ở header) là việc xảy ra ở nơi khác, do rule engine đẩy tới.
            Cùng một alert HIGH có thể xuất hiện ở cả hai chỗ — nhưng ở Pulse thì
            nó là nội dung chính, còn ở chuông thì chỉ là lời nhắc đi tới đó.
          </p>
        </div>
      </DocSection>

      <DocSection title="Nên / Không nên">
        <div className="w-full">
          <DoDont
            dos={[
              "Title nói chuyện gì xảy ra, description nói cần làm gì",
              "Dùng error cho thứ thật sự cần hành động ngay",
              "Kèm action dẫn thẳng tới chỗ xử lý được",
              "Tin đơn giản thì chỉ cần title — đừng cố viết thêm cho đầy",
            ]}
            donts={[
              "Alert đỏ cho mọi thứ — kêu mãi thì hết ai nghe",
              "Title kiểu “Lỗi” mà không nói lỗi gì",
              "Xếp 4 alert chồng nhau đầu trang — không ai đọc quá cái thứ hai",
              "Nút ✕ mà bấm không đóng — có onClose thì phải đóng thật",
            ]}
          />
        </div>
      </DocSection>
    </>
  );
}
