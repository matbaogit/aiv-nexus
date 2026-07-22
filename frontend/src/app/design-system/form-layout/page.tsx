import type { Metadata } from "next";
import { DocHeader, DocSection, DoDont } from "../_components/Doc";
import {
  BasicForm,
  ContactForm,
  IconForm,
  SectionedForm,
} from "./LayoutDemos";

export const metadata: Metadata = {
  title: "Form Layout · AIV Design System",
};

export default function FormLayoutPage() {
  return (
    <>
      <DocHeader
        title="Form Layout"
        intro="Cách xếp các ô nhập lại với nhau. Form dài không đáng sợ — form không có nhịp mới đáng sợ."
        source="src/components/ui/card/Card.tsx + src/components/form/"
      />

      {/* ── FOUNDATION ─────────────────────────────────────────── */}
      <div className="mb-4 border-b border-gray-200 pb-2 dark:border-gray-800">
        <h2 className="text-theme-xs font-semibold uppercase tracking-wide text-brand-500">
          Foundation
        </h2>
      </div>

      <DocSection
        title="Khung chung"
        desc="Form nằm trong Card: header nói form này để làm gì, body chứa ô nhập, footer chứa nút."
      >
        <pre className="w-full overflow-x-auto rounded-xl bg-gray-50 p-4 text-theme-xs leading-relaxed text-gray-700 dark:bg-black/20 dark:text-gray-300">
          {`<Card>
  <CardHeader title="…" desc="…" />
  <form onSubmit={…}>
    <CardBody className="space-y-5">   ← khoảng cách giữa các ô: 20px
      …
    </CardBody>
    <CardFooter>                       ← nút luôn ở đây, ngăn bằng đường kẻ
      <Button type="submit">Lưu</Button>
      <Button type="button" variant="outline">Huỷ</Button>
    </CardFooter>
  </form>
</Card>`}
        </pre>
      </DocSection>

      <DocSection
        title="Một cột hay hai cột"
        desc="Mặc định là MỘT cột. Chỉ tách 2 cột khi hai ô thật sự thuộc về nhau và đều ngắn."
      >
        <div className="w-full space-y-3">
          <div className="rounded-xl bg-gray-50 p-4 dark:bg-white/[0.03]">
            <p className="text-theme-sm text-gray-600 dark:text-gray-400">
              <strong className="text-gray-800 dark:text-gray-200">
                Tách 2 cột:
              </strong>{" "}
              Họ + Tên · Thành phố + Mã bưu chính · Ngày bắt đầu + Ngày kết thúc.
              Chúng ngắn, cùng một ý, và mắt đọc theo cặp.
            </p>
            <p className="mt-2 text-theme-sm text-gray-600 dark:text-gray-400">
              <strong className="text-gray-800 dark:text-gray-200">
                Giữ 1 cột:
              </strong>{" "}
              Email · Địa chỉ · Nội dung. Ô dài mà nhét nửa hàng thì vừa chật vừa
              làm mắt phải nhảy qua nhảy lại giữa hai cột.
            </p>
          </div>
        </div>
      </DocSection>

      {/* ── ELEMENTS ───────────────────────────────────────────── */}
      <div className="mb-4 mt-10 border-b border-gray-200 pb-2 dark:border-gray-800">
        <h2 className="text-theme-xs font-semibold uppercase tracking-wide text-brand-500">
          Elements
        </h2>
      </div>

      <DocSection
        title="1 · Form cơ bản"
        desc="Một việc, một nút. Đừng thêm gì cho có."
      >
        <BasicForm />
      </DocSection>

      <DocSection
        title="2 · Form liên hệ"
        desc="Họ + Tên tách 2 cột, phần còn lại 1 cột. Nút Gửi khoá tới khi chọn chủ đề."
      >
        <ContactForm />
      </DocSection>

      <DocSection
        title="3 · Form có icon"
        desc="Icon làm rõ loại dữ liệu. Nhớ pl-11 để chữ không đè lên icon."
      >
        <IconForm />
      </DocSection>

      <DocSection
        title="4 · Form nhiều phần"
        desc="Chia nhóm bằng tiêu đề + đường kẻ. 12 ô liền một mạch thì không ai điền nổi."
      >
        <SectionedForm />
      </DocSection>

      <DocSection
        title="Nút nằm ở đâu"
        desc="Luôn ở CardFooter, ngăn với ô nhập bằng một đường kẻ."
      >
        <div className="w-full rounded-xl bg-gray-50 p-4 dark:bg-white/[0.03]">
          <p className="text-theme-sm text-gray-600 dark:text-gray-400">
            Hành động chính (Lưu / Gửi) đứng <strong>trước</strong>, Huỷ đứng
            sau. Huỷ dùng <code>variant=&quot;outline&quot;</code> —{" "}
            <strong>không dùng danger</strong>: huỷ một form không phá dữ liệu gì,
            tô đỏ chỉ làm người ta sợ vô cớ.
          </p>
          <p className="mt-2 text-theme-sm text-gray-600 dark:text-gray-400">
            <strong>Nút Huỷ phải khai rõ `type=&quot;button&quot;`</strong> nếu nó
            nằm trong <code>&lt;form&gt;</code>. Button của hệ mặc định là{" "}
            <code>&quot;button&quot;</code> nên đã an toàn sẵn — nhưng đừng dựa
            vào may mắn: khai rõ thì người đọc sau biết đó là chủ ý.
          </p>
        </div>
      </DocSection>

      <DocSection title="Nên / Không nên">
        <div className="w-full">
          <DoDont
            dos={[
              "Mặc định 1 cột. Tách 2 cột chỉ khi hai ô ngắn và cùng một ý",
              "Form dài chia nhóm bằng tiêu đề + đường kẻ",
              "Nút ở CardFooter: chính trước, Huỷ sau",
              "Khoảng cách giữa các ô: space-y-5 (20px)",
            ]}
            donts={[
              "Nhồi 12 ô liền một mạch không chia nhóm",
              "Ép ô dài (email, địa chỉ) vào nửa hàng cho “cân”",
              "Huỷ tô màu danger — nó không phá gì cả",
              "Nút submit lẫn giữa các ô nhập — người dùng tìm không ra",
            ]}
          />
        </div>
      </DocSection>
    </>
  );
}
