import type { Metadata } from "next";
import type { FC, SVGProps } from "react";
import * as Icons from "@/icons";
import { DocHeader, DocSection } from "../_components/Doc";

export const metadata: Metadata = {
  title: "Icons · AIV Design System",
};

/* Đọc thẳng từ barrel export thay vì liệt kê tay — thêm icon mới là trang này
   tự có, không bao giờ lệch với code. */
const ALL = Object.entries(Icons as Record<string, FC<SVGProps<SVGSVGElement>>>)
  .filter(([, C]) => typeof C === "function")
  .sort(([a], [b]) => a.localeCompare(b));

export default function IconsPage() {
  return (
    <>
      <DocHeader
        title="Icons"
        intro={`${ALL.length} icon, nạp qua svgr nên mỗi cái là một React component — tô màu bằng currentColor, không phải file ảnh.`}
        source="src/icons/index.ts"
      />

      <DocSection
        title="Cách dùng"
        desc="Import theo tên từ @/icons. Icon thừa hưởng màu chữ của phần tử cha nên đổi theme là đổi theo."
        code={`import { PlusIcon } from "@/icons";

<PlusIcon />                          // theo màu chữ cha
<PlusIcon className="text-brand-500" /> // ép màu
<Button startIcon={<PlusIcon />}>Thêm</Button>`}
      >
        <div className="flex flex-wrap items-center gap-6">
          <Icons.PlusIcon className="text-gray-700 dark:text-gray-300" />
          <Icons.PlusIcon className="text-brand-500" />
          <Icons.PlusIcon className="text-error-500" />
          <Icons.PlusIcon className="text-success-500" />
          <span className="text-theme-xs text-gray-400">
            cùng một icon, khác màu chữ cha
          </span>
        </div>
      </DocSection>

      <DocSection title={`Toàn bộ (${ALL.length})`}>
        <div className="grid w-full grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
          {ALL.map(([name, Icon]) => (
            <div
              key={name}
              className="flex items-center gap-3 rounded-xl border border-gray-200 p-3 dark:border-gray-800"
            >
              <span className="flex h-8 w-8 shrink-0 items-center justify-center text-gray-700 dark:text-gray-300">
                <Icon />
              </span>
              <code className="truncate text-theme-xs text-gray-500 dark:text-gray-400">
                {name}
              </code>
            </div>
          ))}
        </div>
      </DocSection>
    </>
  );
}
