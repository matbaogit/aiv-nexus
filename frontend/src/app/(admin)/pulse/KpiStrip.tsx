"use client";

import type { PulseResponse } from "@/lib/api";

/**
 * UI-UPGRADE A1 — KPI strip 4 ô (mockup Dashboard 140-194, [nam] soạn).
 * Data từ key additive `counts` của GET /pulse (A1b) — THIẾU key (backend cũ)
 * thì tự ẩn, không vỡ (codex: FE phải chịu được null).
 */
export default function KpiStrip({
  counts,
  risks,
}: {
  counts: PulseResponse["counts"];
  risks: number;
}) {
  if (!counts) return null;
  const pct = counts.tasks_total > 0 ? Math.round((counts.tasks_done / counts.tasks_total) * 100) : 0;
  const cells = [
    { label: "Tài liệu đã cấu trúc", value: String(counts.documents) },
    { label: "Tiến độ công việc", value: `${counts.tasks_done}/${counts.tasks_total} · ${pct}%` },
    { label: "Điểm nghẽn đang vướng", value: String(counts.blockers_active) },
    { label: "Tín hiệu rủi ro", value: String(risks) },
  ];
  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {cells.map((c) => (
        <div
          key={c.label}
          className="rounded-xl border border-gray-200 bg-white px-4 py-3 dark:border-gray-800 dark:bg-white/[0.03]"
        >
          <p className="text-theme-xs font-semibold uppercase tracking-wide text-gray-400">
            {c.label}
          </p>
          <p className="mt-1 text-xl font-bold tabular-nums text-gray-800 dark:text-white/90">
            {c.value}
          </p>
        </div>
      ))}
    </div>
  );
}
