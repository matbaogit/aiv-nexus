import type { Metadata } from "next";
import Badge from "@/components/ui/badge/Badge";
import { DocHeader, DocSection, PropsTable, DoDont } from "../_components/Doc";

export const metadata: Metadata = {
  title: "Badges · AIV Design System",
};

const COLORS = [
  { c: "primary" as const, use: "Vai trò volunteer, nhãn epic" },
  { c: "success" as const, use: "Xong, confidence cao" },
  { c: "warning" as const, use: "Im lặng quá ngưỡng, severity MEDIUM" },
  { c: "error" as const, use: "Bị chặn, severity HIGH" },
  { c: "info" as const, use: "Thông tin trung tính" },
  { c: "light" as const, use: "Nhãn phụ: tên team, vai trò staff" },
  { c: "dark" as const, use: "Nhấn mạnh trên nền sáng" },
];

export default function BadgesPage() {
  return (
    <>
      <DocHeader
        title="Badges"
        intro="Nhãn trạng thái, đọc chứ không bấm. Badge mà bấm được thì nó là nút hoặc link — đừng làm người dùng đoán."
        source="src/components/ui/badge/Badge.tsx"
      />

      <DocSection
        title="Màu"
        desc="Chọn theo nghĩa, không theo mắt. Bảng ánh xạ nghĩa → màu nằm ở trang Màu sắc."
        code={`<Badge color="error">severity HIGH</Badge>`}
      >
        <div className="w-full space-y-3">
          {COLORS.map((x) => (
            <div key={x.c} className="flex flex-wrap items-center gap-4">
              <div className="w-28 shrink-0">
                <Badge color={x.c}>{x.c}</Badge>
              </div>
              <span className="text-theme-sm text-gray-500 dark:text-gray-400">
                {x.use}
              </span>
            </div>
          ))}
        </div>
      </DocSection>

      <DocSection
        title="Variant"
        desc="light là nền nhạt — mặc định, dùng cho hầu hết trường hợp. solid đặc, chỉ dùng khi cần nổi hẳn."
        code={`<Badge variant="light" color="error">HIGH</Badge>
<Badge variant="solid" color="error">HIGH</Badge>`}
      >
        <Badge variant="light" color="error">
          light
        </Badge>
        <Badge variant="solid" color="error">
          solid
        </Badge>
        <Badge variant="light" color="success">
          light
        </Badge>
        <Badge variant="solid" color="success">
          solid
        </Badge>
      </DocSection>

      <DocSection title="Kích thước" code={`<Badge size="sm">sm</Badge>`}>
        <Badge size="sm">sm</Badge>
        <Badge size="md">md — mặc định</Badge>
      </DocSection>

      <DocSection
        title="Dùng thật trong sản phẩm"
        desc="Đây là các badge đang chạy trên Inbox và Pulse."
      >
        <Badge color="primary" variant="light" size="sm">
          volunteer
        </Badge>
        <Badge color="light" size="sm">
          Design
        </Badge>
        <Badge color="error">severity: HIGH</Badge>
        <Badge color="error" size="sm">
          im lặng
        </Badge>
        <Badge color="success" size="sm">
          confidence: high
        </Badge>
        <Badge color="warning" size="sm">
          confidence: low
        </Badge>
      </DocSection>

      <DocSection title="Props">
        <div className="w-full">
          <PropsTable
            rows={[
              {
                prop: "color",
                type: '"primary" | "success" | "error" | "warning" | "info" | "light" | "dark"',
                def: '"primary"',
                desc: "Màu theo nghĩa",
              },
              {
                prop: "variant",
                type: '"light" | "solid"',
                def: '"light"',
                desc: "Nền nhạt hay nền đặc",
              },
              {
                prop: "size",
                type: '"sm" | "md"',
                def: '"md"',
                desc: "Cỡ badge",
              },
              {
                prop: "startIcon / endIcon",
                type: "ReactNode",
                desc: "Icon trước / sau nhãn",
              },
            ]}
          />
        </div>
      </DocSection>

      <DocSection title="Nên / Không nên">
        <div className="w-full">
          <DoDont
            dos={[
              "Nhãn ngắn, 1–2 từ",
              "Chọn màu theo nghĩa: đỏ = severity HIGH, tím = volunteer",
              "Dùng size sm khi badge nằm trong bảng hoặc card chật",
            ]}
            donts={[
              "Nhét cả câu vào badge",
              "Gắn onClick lên badge — cần bấm thì dùng Button hoặc Link",
              "Dùng đỏ chỉ vì muốn nổi, dù chẳng có gì nghiêm trọng — kêu mãi thì hết ai nghe",
            ]}
          />
        </div>
      </DocSection>
    </>
  );
}
