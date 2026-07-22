import type { Metadata } from "next";
import Link from "next/link";
import Badge from "@/components/ui/badge/Badge";
import { DS_NAV } from "./nav";

export const metadata: Metadata = {
  title: "AIV Design System",
};

const PRINCIPLES = [
  {
    title: "Gọi theo nghĩa, không gọi theo màu",
    body: "Component dùng --color-severity-high, không dùng red-500. Đổi thương hiệu thì sửa đúng một chỗ, không đi lùng hex trong 50 file.",
  },
  {
    title: "Không hardcode",
    body: "Không hex, không cỡ chữ lẻ, không px tuỳ hứng. Ngoại lệ duy nhất là màu chart — và nó bị gom về một file.",
  },
  {
    title: "Dark mode không phải tuỳ chọn",
    body: "Mọi component sống được ở cả 2 theme. Pulse hay được mở lúc 11h đêm — đó là lúc người ta cần nó nhất.",
  },
  {
    title: "Bàn phím và screen reader là bắt buộc",
    body: "Nút có focus ring, icon-only có aria-label, nhóm có role. Không tự chế nút bằng <div>.",
  },
];

export default function DesignSystemOverview() {
  const built = DS_NAV.flatMap((s) => s.items).filter(
    (i) => !i.planned && i.path !== "/design-system",
  );
  const planned = DS_NAV.flatMap((s) => s.items).filter((i) => i.planned);

  return (
    <>
      <header className="mb-8">
        <Badge color="primary">v0.1 · đang dựng</Badge>
        <h1 className="mt-4 text-title-sm font-bold text-gray-800 dark:text-white/90">
          AIV Design System
        </h1>
        <p className="mt-2 max-w-2xl text-gray-500 dark:text-gray-400">
          Nguồn sự thật duy nhất về token và component của AIV Nexus. Mở trang
          này <strong>trước khi</strong> dựng UI mới — để 6 người không dựng ra 6
          cái button khác nhau.
        </p>
      </header>

      <section className="mb-8 rounded-2xl border border-gray-200 bg-white p-6 dark:border-gray-800 dark:bg-white/[0.03]">
        <h2 className="text-base font-semibold text-gray-800 dark:text-white/90">
          Hệ này từ đâu ra
        </h2>
        <p className="mt-2 max-w-3xl text-theme-sm text-gray-500 dark:text-gray-400">
          Hai thứ, và chỉ hai thứ:{" "}
          <strong className="text-gray-700 dark:text-gray-300">
            Tailwind CSS
          </strong>{" "}
          làm nền kỹ thuật, và{" "}
          <strong className="text-gray-700 dark:text-gray-300">
            hệ thống nhận diện AIV Nexus
          </strong>{" "}
          quyết định nó trông ra sao. Thang màu dựng từ chính file logo — bốn bậc
          neo là màu trích thẳng ra, không phải chọn cho hợp mắt. Token đặt tên
          theo nghĩa của <em>nghiệp vụ AIV</em>: volunteer, severity, confidence.
        </p>
        <p className="mt-3 max-w-3xl text-theme-sm text-gray-500 dark:text-gray-400">
          Đây <strong>không phải</strong> theme của một đơn vị nào khác dán nhãn
          lại. Không kế thừa bảng màu, không kế thừa font, không kế thừa cách đặt
          tên. Nav bên trái chỉ liệt kê thứ{" "}
          <strong className="text-gray-700 dark:text-gray-300">
            thật sự có trong code
          </strong>{" "}
          — có code mà chưa có tài liệu thì ghi rõ “sắp có”, không giấu.
        </p>
      </section>

      <section className="mb-8">
        <h2 className="mb-3 text-base font-semibold text-gray-800 dark:text-white/90">
          Bốn nguyên tắc
        </h2>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {PRINCIPLES.map((p, i) => (
            <div
              key={p.title}
              className="rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-white/[0.03]"
            >
              <span className="text-theme-xs font-semibold text-brand-500">
                {String(i + 1).padStart(2, "0")}
              </span>
              <h3 className="mt-1 text-theme-sm font-semibold text-gray-800 dark:text-white/90">
                {p.title}
              </h3>
              <p className="mt-1.5 text-theme-sm text-gray-500 dark:text-gray-400">
                {p.body}
              </p>
            </div>
          ))}
        </div>
      </section>

      <section className="mb-8">
        <h2 className="mb-3 text-base font-semibold text-gray-800 dark:text-white/90">
          Đã có ({built.length})
        </h2>
        <div className="flex flex-wrap gap-2">
          {built.map((i) => (
            <Link
              key={i.path}
              href={i.path}
              className="rounded-lg border border-gray-200 px-3 py-2 text-theme-sm text-gray-600 transition-colors hover:border-brand-500 hover:text-brand-500 dark:border-gray-800 dark:text-gray-400"
            >
              {i.name}
            </Link>
          ))}
        </div>

        {planned.length > 0 && (
          <>
            <h2 className="mb-3 mt-6 text-base font-semibold text-gray-800 dark:text-white/90">
              Chưa dựng ({planned.length})
            </h2>
            <p className="mb-3 max-w-2xl text-theme-sm text-gray-500 dark:text-gray-400">
              Component đã có trong code nhưng <strong>chưa có tài liệu</strong>.
              Ghi ra đây thay vì giấu đi — biết mình thiếu gì thì hơn là tưởng
              mình đủ.
            </p>
            <div className="flex flex-wrap gap-2">
              {planned.map((i) => (
                <span
                  key={i.path}
                  className="rounded-lg border border-dashed border-gray-300 px-3 py-2 text-theme-sm text-gray-400 dark:border-gray-700 dark:text-gray-600"
                >
                  {i.name}
                </span>
              ))}
            </div>
          </>
        )}
      </section>

      <section className="rounded-2xl bg-gray-50 p-6 dark:bg-white/[0.03]">
        <h2 className="text-base font-semibold text-gray-800 dark:text-white/90">
          Thêm component mới
        </h2>
        <ol className="mt-3 space-y-2 text-theme-sm text-gray-600 dark:text-gray-400">
          <li>
            <strong>1.</strong> Tìm trong nav trước — có sẵn thì dùng, đừng dựng
            cái thứ hai.
          </li>
          <li>
            <strong>2.</strong> Đặt component dùng chung ở{" "}
            <code className="rounded bg-white px-1.5 py-0.5 text-theme-xs dark:bg-black/20">
              src/components/ui/
            </code>
            .
          </li>
          <li>
            <strong>3.</strong> Thêm 1 dòng vào{" "}
            <code className="rounded bg-white px-1.5 py-0.5 text-theme-xs dark:bg-black/20">
              design-system/nav.ts
            </code>{" "}
            và dựng trang tài liệu — có Foundation (token, trạng thái, a11y) và
            Elements (biến thể, ví dụ dùng thật).
          </li>
        </ol>
      </section>
    </>
  );
}
