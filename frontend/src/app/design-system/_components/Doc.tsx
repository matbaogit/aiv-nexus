import type { ReactNode } from "react";

/** Tiêu đề trang tài liệu. */
export function DocHeader({
  title,
  intro,
  source,
}: {
  title: string;
  intro: string;
  source?: string;
}) {
  return (
    <header className="mb-8">
      <h1 className="text-title-sm font-bold text-gray-800 dark:text-white/90">
        {title}
      </h1>
      <p className="mt-2 max-w-2xl text-gray-500 dark:text-gray-400">{intro}</p>
      {source && (
        <p className="mt-3 text-theme-xs text-gray-400">
          Nguồn:{" "}
          <code className="rounded bg-gray-100 px-1.5 py-0.5 dark:bg-white/[0.06]">
            {source}
          </code>
        </p>
      )}
    </header>
  );
}

/** Một mục tài liệu: mô tả + khu demo sống + code. */
export function DocSection({
  title,
  desc,
  children,
  code,
}: {
  title: string;
  desc?: string;
  children: ReactNode;
  code?: string;
}) {
  return (
    <section className="mb-8">
      <h2 className="text-base font-semibold text-gray-800 dark:text-white/90">
        {title}
      </h2>
      {desc && (
        <p className="mt-1 max-w-2xl text-theme-sm text-gray-500 dark:text-gray-400">
          {desc}
        </p>
      )}

      <div className="mt-4 rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-white/[0.03]">
        <div className="flex flex-wrap items-center gap-3 p-6">{children}</div>
        {code && (
          <pre className="overflow-x-auto border-t border-gray-200 bg-gray-50 p-4 text-theme-xs leading-relaxed text-gray-700 dark:border-gray-800 dark:bg-black/20 dark:text-gray-300">
            <code>{code}</code>
          </pre>
        )}
      </div>
    </section>
  );
}

/** Bảng props. */
export function PropsTable({
  rows,
}: {
  rows: { prop: string; type: string; def?: string; desc: string }[];
}) {
  return (
    <div className="overflow-x-auto rounded-2xl border border-gray-200 dark:border-gray-800">
      <table className="w-full min-w-[640px] text-left text-theme-sm">
        <thead className="bg-gray-50 dark:bg-white/[0.03]">
          <tr className="text-theme-xs uppercase text-gray-400">
            <th className="px-4 py-3 font-medium">Prop</th>
            <th className="px-4 py-3 font-medium">Kiểu</th>
            <th className="px-4 py-3 font-medium">Mặc định</th>
            <th className="px-4 py-3 font-medium">Mô tả</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr
              key={r.prop}
              className="border-t border-gray-100 dark:border-gray-800/60"
            >
              <td className="px-4 py-3">
                <code className="text-brand-600 dark:text-brand-400">
                  {r.prop}
                </code>
              </td>
              <td className="px-4 py-3 text-gray-500 dark:text-gray-400">
                <code className="text-theme-xs">{r.type}</code>
              </td>
              <td className="px-4 py-3 text-gray-500 dark:text-gray-400">
                {r.def ? <code className="text-theme-xs">{r.def}</code> : "—"}
              </td>
              <td className="px-4 py-3 text-gray-600 dark:text-gray-300">
                {r.desc}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Nên / Không nên — đặt cạnh nhau để đọc là thấy khác biệt. */
export function DoDont({
  dos,
  donts,
}: {
  dos: string[];
  donts: string[];
}) {
  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
      <div className="rounded-2xl border border-success-500/40 bg-success-50 p-5 dark:bg-success-500/10">
        <h3 className="text-theme-sm font-semibold text-success-600 dark:text-success-400">
          ✓ Nên
        </h3>
        <ul className="mt-2 space-y-1.5">
          {dos.map((d) => (
            <li
              key={d}
              className="text-theme-sm text-gray-700 dark:text-gray-300"
            >
              {d}
            </li>
          ))}
        </ul>
      </div>
      <div className="rounded-2xl border border-error-500/40 bg-error-50 p-5 dark:bg-error-500/10">
        <h3 className="text-theme-sm font-semibold text-error-600 dark:text-error-400">
          ✕ Không nên
        </h3>
        <ul className="mt-2 space-y-1.5">
          {donts.map((d) => (
            <li
              key={d}
              className="text-theme-sm text-gray-700 dark:text-gray-300"
            >
              {d}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
