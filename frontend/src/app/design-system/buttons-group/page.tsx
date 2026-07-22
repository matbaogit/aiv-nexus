import type { Metadata } from "next";
import Button from "@/components/ui/button/Button";
import ButtonGroup from "@/components/ui/button/ButtonGroup";
import {
  AngleLeftIcon,
  AngleRightIcon,
  ListIcon,
  GridIcon,
  TableIcon,
} from "@/icons";
import { DocHeader, DocSection, PropsTable, DoDont } from "../_components/Doc";

export const metadata: Metadata = {
  title: "Buttons Group · AIV Design System",
};

export default function ButtonsGroupPage() {
  return (
    <>
      <DocHeader
        title="Buttons Group"
        intro="Gộp nhiều nút thành một khối liền. Chỉ dùng khi các nút là cùng một nhóm lựa chọn — không dùng để xếp các hành động rời nhau."
        source="src/components/ui/button/ButtonGroup.tsx"
      />

      {/* ── FOUNDATION ─────────────────────────────────────────── */}
      <div className="mb-4 border-b border-gray-200 pb-2 dark:border-gray-800">
        <h2 className="text-theme-xs font-semibold uppercase tracking-wide text-brand-500">
          Foundation
        </h2>
      </div>

      <DocSection
        title="Cấu tạo"
        desc="Chỉ bo góc ngoài cùng, các cạnh trong phẳng và dính nhau. Viền giữa hai nút chồng lên nhau 1px nên không bị dày gấp đôi."
      >
        <div className="w-full overflow-x-auto">
          <table className="w-full min-w-[520px] text-left text-theme-sm">
            <tbody>
              {[
                ["Bo góc ngoài", "rounded-l-lg (đầu) · rounded-r-lg (cuối)"],
                ["Cạnh trong", "rounded-none"],
                ["Chồng viền", "-ml-px từ nút thứ 2 trở đi"],
                ["Vòng focus", "z-10 khi focus — không bị nút kế bên đè lên"],
                ["Ngữ nghĩa", 'role="group" + aria-label'],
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
        title="Kích thước"
        desc="Mọi nút trong nhóm phải cùng size. Trộn size là các cạnh lệch nhau, khối vỡ ngay."
      >
        {/* Mỗi nhóm nằm trong div riêng: ButtonGroup là inline-flex nên để cạnh
            nhau chúng chảy chung một hàng, trông như MỘT nhóm 4 nút. */}
        <div className="w-full space-y-4">
          <div>
            <ButtonGroup ariaLabel="Ví dụ size sm">
              <Button size="sm" variant="outline">
                Nhỏ
              </Button>
              <Button size="sm" variant="outline">
                Nhỏ
              </Button>
            </ButtonGroup>
          </div>
          <div>
            <ButtonGroup ariaLabel="Ví dụ size lg">
              <Button size="lg" variant="outline">
                Lớn
              </Button>
              <Button size="lg" variant="outline">
                Lớn
              </Button>
            </ButtonGroup>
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
        title="Primary Button Group"
        desc="Cả nhóm là hành động chính. Dùng khi nhóm nút là thứ quan trọng nhất trên màn hình."
        code={`<ButtonGroup ariaLabel="Lọc theo severity">
  <Button variant="primary">Tất cả</Button>
  <Button variant="primary">HIGH</Button>
  <Button variant="primary">MEDIUM</Button>
</ButtonGroup>`}
      >
        <ButtonGroup ariaLabel="Lọc theo severity">
          <Button variant="primary">Tất cả</Button>
          <Button variant="primary">HIGH</Button>
          <Button variant="primary">MEDIUM</Button>
        </ButtonGroup>
      </DocSection>

      <DocSection
        title="Primary Button Group with Left Icon"
        desc="Icon đứng trước nhãn — làm rõ nghĩa, không thay nhãn."
        code={`<ButtonGroup ariaLabel="Điều hướng">
  <Button variant="primary" startIcon={<AngleLeftIcon />}>Trước</Button>
  <Button variant="primary" startIcon={<ListIcon />}>Danh sách</Button>
  <Button variant="primary" startIcon={<AngleRightIcon />}>Sau</Button>
</ButtonGroup>`}
      >
        <ButtonGroup ariaLabel="Điều hướng">
          <Button variant="primary" startIcon={<AngleLeftIcon />}>
            Trước
          </Button>
          <Button variant="primary" startIcon={<ListIcon />}>
            Danh sách
          </Button>
          <Button variant="primary" startIcon={<AngleRightIcon />}>
            Sau
          </Button>
        </ButtonGroup>
      </DocSection>

      <DocSection
        title="Primary Button Group with Right Icon"
        desc="Icon đứng sau nhãn — hợp với hành động dẫn đi tiếp."
        code={`<ButtonGroup ariaLabel="Điều hướng">
  <Button variant="primary" endIcon={<AngleLeftIcon />}>Trước</Button>
  <Button variant="primary" endIcon={<AngleRightIcon />}>Sau</Button>
</ButtonGroup>`}
      >
        <ButtonGroup ariaLabel="Điều hướng — icon phải">
          <Button variant="primary" endIcon={<AngleLeftIcon />}>
            Trước
          </Button>
          <Button variant="primary" endIcon={<ListIcon />}>
            Danh sách
          </Button>
          <Button variant="primary" endIcon={<AngleRightIcon />}>
            Sau
          </Button>
        </ButtonGroup>
      </DocSection>

      <DocSection
        title="Secondary Button Group"
        desc="Mặc định nên dùng. Nhóm lọc, nhóm đổi kiểu hiển thị hiếm khi là hành động chính của màn hình."
        code={`<ButtonGroup ariaLabel="Khoảng thời gian">
  <Button variant="secondary">7 ngày</Button>
  <Button variant="secondary">30 ngày</Button>
  <Button variant="secondary">Tất cả</Button>
</ButtonGroup>`}
      >
        <ButtonGroup ariaLabel="Khoảng thời gian">
          <Button variant="secondary">7 ngày</Button>
          <Button variant="secondary">30 ngày</Button>
          <Button variant="secondary">Tất cả</Button>
        </ButtonGroup>
      </DocSection>

      <DocSection
        title="Secondary Button Group with Left Icon"
        code={`<ButtonGroup ariaLabel="Kiểu hiển thị">
  <Button variant="secondary" startIcon={<ListIcon />}>Danh sách</Button>
  <Button variant="secondary" startIcon={<GridIcon />}>Lưới</Button>
  <Button variant="secondary" startIcon={<TableIcon />}>Bảng</Button>
</ButtonGroup>`}
      >
        <ButtonGroup ariaLabel="Kiểu hiển thị">
          <Button variant="secondary" startIcon={<ListIcon />}>
            Danh sách
          </Button>
          <Button variant="secondary" startIcon={<GridIcon />}>
            Lưới
          </Button>
          <Button variant="secondary" startIcon={<TableIcon />}>
            Bảng
          </Button>
        </ButtonGroup>
      </DocSection>

      <DocSection
        title="Secondary Button Group with Right Icon"
        code={`<ButtonGroup ariaLabel="Kiểu hiển thị">
  <Button variant="secondary" endIcon={<ListIcon />}>Danh sách</Button>
  <Button variant="secondary" endIcon={<GridIcon />}>Lưới</Button>
</ButtonGroup>`}
      >
        <ButtonGroup ariaLabel="Kiểu hiển thị — icon phải">
          <Button variant="secondary" endIcon={<ListIcon />}>
            Danh sách
          </Button>
          <Button variant="secondary" endIcon={<GridIcon />}>
            Lưới
          </Button>
          <Button variant="secondary" endIcon={<TableIcon />}>
            Bảng
          </Button>
        </ButtonGroup>
      </DocSection>

      <DocSection
        title="Có trạng thái chọn"
        desc="Mục đang chọn dùng primary, các mục còn lại dùng secondary. Kèm aria-pressed để screen reader biết cái nào đang bật — chỉ đổi màu thôi thì người không nhìn được sẽ không biết gì."
        code={`<ButtonGroup ariaLabel="Khoảng thời gian">
  <Button variant="primary" aria-pressed>7 ngày</Button>
  <Button variant="secondary">30 ngày</Button>
</ButtonGroup>`}
      >
        <ButtonGroup ariaLabel="Khoảng thời gian — có chọn">
          <Button variant="primary" aria-pressed>
            7 ngày
          </Button>
          <Button variant="secondary">30 ngày</Button>
          <Button variant="secondary">Tất cả</Button>
        </ButtonGroup>
      </DocSection>

      <DocSection
        title="Chỉ icon"
        desc="Tiết kiệm chỗ trong toolbar. Mỗi nút vẫn bắt buộc có aria-label."
        code={`<ButtonGroup ariaLabel="Kiểu hiển thị">
  <Button iconOnly variant="primary" startIcon={<ListIcon />} aria-label="Danh sách" aria-pressed />
  <Button iconOnly variant="secondary" startIcon={<GridIcon />} aria-label="Lưới" />
</ButtonGroup>`}
      >
        <ButtonGroup ariaLabel="Kiểu hiển thị — chỉ icon">
          <Button
            iconOnly
            variant="primary"
            startIcon={<ListIcon />}
            aria-label="Danh sách"
            aria-pressed
          />
          <Button
            iconOnly
            variant="secondary"
            startIcon={<GridIcon />}
            aria-label="Lưới"
          />
          <Button
            iconOnly
            variant="secondary"
            startIcon={<TableIcon />}
            aria-label="Bảng"
          />
        </ButtonGroup>
      </DocSection>

      <DocSection title="Props">
        <div className="w-full">
          <PropsTable
            rows={[
              {
                prop: "children",
                type: "ReactNode",
                desc: "Các <Button> — phải cùng variant và cùng size",
              },
              {
                prop: "ariaLabel",
                type: "string",
                desc: "Nhãn của cả nhóm, vd “Lọc theo severity”",
              },
              {
                prop: "className",
                type: "string",
                desc: "Class thêm cho container",
              },
            ]}
          />
        </div>
      </DocSection>

      <DocSection title="Nên / Không nên">
        <div className="w-full">
          <DoDont
            dos={[
              "Dùng cho lựa chọn cùng loại: lọc, đổi khoảng thời gian, đổi kiểu hiển thị",
              "Mặc định chọn secondary — nhóm lọc hiếm khi là hành động chính của màn hình",
              "Mục đang chọn: primary + aria-pressed",
              "Đặt ariaLabel cho nhóm — screen reader đọc chúng như một khối",
            ]}
            donts={[
              "Xếp hành động rời nhau: “Lưu” dính liền “Xoá” trông như một lựa chọn, rất dễ bấm nhầm",
              "Trộn primary với danger trong cùng nhóm",
              "Trộn size — cạnh lệch nhau, khối vỡ ngay",
              "Nhồi quá 4–5 nút — quá số đó thì dùng dropdown hoặc tabs",
            ]}
          />
        </div>
      </DocSection>
    </>
  );
}
