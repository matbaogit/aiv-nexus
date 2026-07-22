import type { Metadata } from "next";
import Badge from "@/components/ui/badge/Badge";
import Button from "@/components/ui/button/Button";
import {
  Table,
  TableBody,
  TableCell,
  TableEmpty,
  TableHeader,
  TableRow,
  TableWrap,
} from "@/components/ui/table";
import { DocHeader, DocSection, PropsTable, DoDont } from "../_components/Doc";
import DataTableDemo from "./DataTableDemo";

export const metadata: Metadata = {
  title: "Tables · AIV Design System",
};

const ROWS = [
  { field: "Hạn poster", value: "20/07/2026", src: "clm-1", v: 3 },
  { field: "Địa điểm", value: "Hội trường B (120 chỗ)", src: "clm-3", v: 2 },
  { field: "Hạn gửi file cho nhà in", value: "25/07/2026", src: "clm-2", v: 1 },
];

export default function TablesPage() {
  return (
    <>
      <DocHeader
        title="Tables"
        intro="Bảng để so sánh nhiều dòng cùng một lúc. Nếu chỉ đọc từng dòng một thì đó là danh sách, không phải bảng."
        source="src/components/ui/table/index.tsx"
      />

      {/* ── FOUNDATION ─────────────────────────────────────────── */}
      <div className="mb-4 border-b border-gray-200 pb-2 dark:border-gray-800">
        <h2 className="text-theme-xs font-semibold uppercase tracking-wide text-brand-500">
          Foundation
        </h2>
      </div>

      <DocSection
        title="Cấu tạo"
        desc="TableWrap bọc ngoài — đây là phần dễ quên nhất và cũng là phần quan trọng nhất."
      >
        <pre className="w-full overflow-x-auto rounded-xl bg-gray-50 p-4 text-theme-xs leading-relaxed text-gray-700 dark:bg-black/20 dark:text-gray-300">
          {`<TableWrap>              viền + bo góc + CUỘN NGANG
  <Table>                min-w-[560px] — dưới ngưỡng này thì cuộn
    <TableHeader>        nền xám, chữ nhỏ, viết hoa
      <TableRow>
        <TableCell isHeader>…</TableCell>
    <TableBody>
      <TableRow>         kẻ ngang mảnh giữa các dòng
        <TableCell>…</TableCell>
        <TableCell align="right">…</TableCell>   ← cột số
      <TableEmpty colSpan={4}>…</TableEmpty>     ← khi rỗng`}
        </pre>
      </DocSection>

      <DocSection
        title="Vì sao phải có TableWrap"
        desc="Bảng rộng hơn màn hình là chuyện thường — vấn đề là nó tràn đi đâu."
      >
        <div className="w-full space-y-3">
          <div className="rounded-xl bg-gray-50 p-4 dark:bg-white/[0.03]">
            <p className="text-theme-sm text-gray-600 dark:text-gray-400">
              <code>TableWrap</code> có <code>overflow-x-auto</code>, nên bảng
              rộng <strong>cuộn bên trong khung của nó</strong>. Thiếu nó thì
              bảng đẩy <strong>cả trang</strong> trượt ngang — sidebar, header,
              mọi thứ lệch theo, và trên điện thoại thì hỏng hẳn. Đây là lỗi
              layout hay gặp nhất với bảng.
            </p>
          </div>
        </div>
      </DocSection>

      <DocSection
        title="Token đang dùng"
        desc="Style nằm trong component. Chỗ gọi chỉ truyền dữ liệu, không style lại."
      >
        <div className="w-full overflow-x-auto">
          <table className="w-full min-w-[520px] text-left text-theme-sm">
            <tbody>
              {[
                ["Khung", "rounded-2xl · border-gray-200"],
                ["Đầu bảng", "bg-gray-50 · text-theme-xs · uppercase · gray-400"],
                ["Ô", "px-4 py-3 · text-theme-sm"],
                ["Kẻ dòng", "border-t border-gray-100 · first:border-t-0"],
                ["Bề rộng tối thiểu", "min-w-[560px] → dưới mức này thì cuộn"],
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
        title="DataTable — bảng có thao tác"
        desc="Chọn dòng · sắp xếp · kéo giãn cột · ẩn cột · phân trang. Thử: kéo mép phải của header, bấm tên cột để sắp xếp, tích vài dòng."
        code={`<DataTable
  columns={COLUMNS}          // { key, header, width, minWidth, sortable, align, render }
  rows={ROWS}
  rowKey={(r) => r.id}
  selectable
  bulkActions={(ids) => <Button variant="danger">Xoá {ids.length}</Button>}
  toolbar={<Button startIcon={<PlusIcon />}>Tạo mới</Button>}
/>`}
      >
        <DataTableDemo />
      </DocSection>

      <DocSection
        title="Bốn quyết định trong DataTable"
        desc="Mấy chỗ dễ làm sai mà nhìn không ra."
      >
        <div className="w-full space-y-3">
          {[
            [
              "“Chọn tất cả” chỉ quét TRANG HIỆN TẠI",
              "Không phải cả 500 dòng ở các trang chưa xem. Tích một ô rồi bấm Xoá mà nó xoá luôn thứ mình chưa nhìn thấy là kiểu gì cũng có người mất dữ liệu.",
            ],
            [
              "Kéo giãn cột dùng được bằng bàn phím",
              "Tay nắm có tabIndex + ← →  (Shift để nhảy nhanh). Kéo chuột là thao tác KHÔNG thể làm bằng bàn phím — chỉ có chuột thì tính năng này loại người dùng bàn phím ra ngoài.",
            ],
            [
              "table-fixed + truncate",
              "Thiếu table-fixed thì trình duyệt tự chia lại cột và width bị bỏ qua — kéo thành vô nghĩa. Thiếu truncate thì chữ dài đẩy cột giãn ra, cũng vô nghĩa nốt.",
            ],
            [
              "Không ẩn được cột cuối cùng",
              "Bảng 0 cột là bảng chết, và không có cách nào bấm để hiện lại. Menu cột chặn ở mức còn 1.",
            ],
          ].map(([t, d]) => (
            <div
              key={t}
              className="rounded-xl border border-gray-200 p-4 dark:border-gray-800"
            >
              <p className="text-theme-sm font-medium text-gray-800 dark:text-white/90">
                {t}
              </p>
              <p className="mt-1 text-theme-sm text-gray-600 dark:text-gray-400">
                {d}
              </p>
            </div>
          ))}
        </div>
      </DocSection>

      <DocSection
        title="Vì sao không kéo lib bảng vào"
        desc="TanStack Table là lựa chọn mặc định của nhiều người — đây là lý do lần này không."
      >
        <div className="w-full rounded-xl bg-gray-50 p-4 dark:bg-white/[0.03]">
          <p className="text-theme-sm text-gray-600 dark:text-gray-400">
            Bộ này cần đúng 5 tính năng, tự viết hết là ~250 dòng. Thêm lib là
            +14KB, thêm một API phải học, và{" "}
            <strong>vẫn phải tự style toàn bộ</strong> — nó là headless.{" "}
            <strong>
              Khi nào cần gộp nhóm, ghim cột, hoặc cuộn ảo cho hàng nghìn dòng
              thì hãy đổi
            </strong>{" "}
            — lúc đó lib mới trả đủ tiền vé.
          </p>
        </div>
      </DocSection>

      <DocSection
        title="Bảng cơ bản"
        desc="Chỉ để đọc, không thao tác. Đang chạy thật ở surface 5 · Hiện trạng."
        code={`<TableWrap>
  <Table>
    <TableHeader>
      <TableRow>
        <TableCell isHeader>Mục</TableCell>
        <TableCell isHeader align="right">Phiên bản</TableCell>
      </TableRow>
    </TableHeader>
    <TableBody>
      {rows.map((r) => (
        <TableRow key={r.id}>
          <TableCell>{r.field}</TableCell>
          <TableCell align="right">{r.v}</TableCell>
        </TableRow>
      ))}
    </TableBody>
  </Table>
</TableWrap>`}
      >
        <div className="w-full">
          <TableWrap>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableCell isHeader>Mục</TableCell>
                  <TableCell isHeader>Giá trị</TableCell>
                  <TableCell isHeader>Nguồn gốc</TableCell>
                  <TableCell isHeader align="right">
                    Phiên bản
                  </TableCell>
                </TableRow>
              </TableHeader>
              <TableBody>
                {ROWS.map((r) => (
                  <TableRow key={r.src}>
                    <TableCell className="text-gray-500 dark:text-gray-400">
                      {r.field}
                    </TableCell>
                    <TableCell>
                      <span className="font-medium text-gray-800 dark:text-white/90">
                        {r.value}
                      </span>
                    </TableCell>
                    <TableCell>
                      <code className="text-theme-xs text-brand-600 dark:text-brand-400">
                        {r.src}
                      </code>
                    </TableCell>
                    <TableCell align="right" className="text-gray-500">
                      {r.v}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableWrap>
        </div>
      </DocSection>

      <DocSection
        title="Cột số căn phải"
        desc="align='right' cho mọi cột chứa số. Số căn trái thì hàng đơn vị không thẳng nhau, mắt phải đọc từng con một."
      >
        <div className="w-full grid-cols-2 gap-4 sm:grid">
          <div>
            <p className="mb-2 text-theme-xs text-error-500">
              ✕ căn trái — khó so sánh
            </p>
            <TableWrap>
              <Table className="min-w-0">
                <TableBody>
                  {["7", "142", "1.024"].map((n) => (
                    <TableRow key={n}>
                      <TableCell>Số nguồn</TableCell>
                      <TableCell>{n}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableWrap>
          </div>
          <div>
            <p className="mb-2 text-theme-xs text-success-600">
              ✓ căn phải — hàng đơn vị thẳng nhau
            </p>
            <TableWrap>
              <Table className="min-w-0">
                <TableBody>
                  {["7", "142", "1.024"].map((n) => (
                    <TableRow key={n}>
                      <TableCell>Số nguồn</TableCell>
                      <TableCell align="right">{n}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableWrap>
          </div>
        </div>
      </DocSection>

      <DocSection
        title="Bảng rỗng"
        desc="Nói rõ vì sao rỗng và làm gì tiếp. Bảng trắng trơn làm người dùng tưởng hệ thống hỏng."
        code={`<TableEmpty colSpan={4}>
  Chưa có mục nào được xác nhận. Vào <strong>Soát trích xuất</strong>…
</TableEmpty>`}
      >
        <div className="w-full">
          <TableWrap>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableCell isHeader>Mục</TableCell>
                  <TableCell isHeader>Giá trị</TableCell>
                </TableRow>
              </TableHeader>
              <TableBody>
                <TableEmpty colSpan={2}>
                  Chưa có mục nào được xác nhận. Vào{" "}
                  <strong>Soát trích xuất</strong> và bấm{" "}
                  <strong>Đúng rồi</strong> ở ít nhất một mục.
                </TableEmpty>
              </TableBody>
            </Table>
          </TableWrap>
        </div>
      </DocSection>

      <DocSection
        title="Ô trống trong dòng"
        desc="Giá trị null KHÔNG được hiện ra 'undefined'. Dùng — kèm nhãn nói vì sao trống."
      >
        <div className="w-full">
          <TableWrap>
            <Table>
              <TableBody>
                <TableRow>
                  <TableCell className="text-gray-500">Ngân sách</TableCell>
                  <TableCell>
                    <span className="text-gray-400">
                      —{" "}
                      <Badge color="warning" size="sm">
                        Cần làm rõ
                      </Badge>
                    </span>
                  </TableCell>
                </TableRow>
              </TableBody>
            </Table>
          </TableWrap>
        </div>
      </DocSection>

      <DocSection title="Props">
        <div className="w-full">
          <PropsTable
            rows={[
              {
                prop: "TableWrap",
                type: "{ children, className? }",
                desc: "Bọc ngoài — viền, bo góc, và cuộn ngang. Đừng bỏ",
              },
              {
                prop: "Table",
                type: "{ children, className? }",
                desc: "min-w-[560px] mặc định; className=\"min-w-0\" nếu bảng hẹp",
              },
              {
                prop: "TableCell.isHeader",
                type: "boolean",
                def: "false",
                desc: "true → render <th> thay vì <td>",
              },
              {
                prop: "TableCell.align",
                type: '"left" | "right"',
                def: '"left"',
                desc: "right cho mọi cột số",
              },
              {
                prop: "TableEmpty.colSpan",
                type: "number",
                desc: "Phải bằng số cột, nếu không dòng rỗng lệch khỏi bảng",
              },
            ]}
          />
        </div>
      </DocSection>

      <DocSection title="Nên / Không nên">
        <div className="w-full">
          <DoDont
            dos={[
              "Luôn bọc TableWrap — bảng cuộn trong khung, không đẩy cả trang",
              "Cột số dùng align=\"right\"",
              "Bảng rỗng nói rõ phải làm gì tiếp",
              "Giá trị null hiện “—” + nhãn lý do, không để undefined",
            ]}
            donts={[
              "Dùng bảng cho dữ liệu chỉ đọc từng dòng — đó là danh sách",
              "Tự style <table> trong page — style đã nằm trong component",
              "Nhồi nút vào mọi ô — bảng để đọc, không phải bảng điều khiển",
              "colSpan sai số cột — dòng rỗng lệch ra khỏi bảng",
            ]}
          />
        </div>
      </DocSection>
    </>
  );
}
