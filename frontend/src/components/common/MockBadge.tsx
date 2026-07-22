import { IS_MOCK } from "@/lib/api";

/**
 * Badge "DỮ LIỆU MOCK" — hiện trên MỌI surface khi FE còn chạy dữ liệu giả.
 *
 * `06_DEMO_IMPLEMENTATION_PLAN.md` §1 cấm mock data trong FE khi demo. Badge
 * này để không ai lỡ quay demo nhầm bản mock — và để chính chúng ta nhìn là
 * biết còn nợ việc gỡ.
 *
 * Tự biến mất khi `IS_MOCK = false` (lúc đổi seam sang API thật), nên không
 * ai phải nhớ đi xoá badge ở 7 chỗ.
 */
export default function MockBadge() {
  if (!IS_MOCK) return null;

  return (
    <div className="mb-4 flex flex-wrap items-center gap-2 rounded-xl border border-warning-500/40 bg-warning-50 px-4 py-2.5 dark:bg-warning-500/10">
      <span className="rounded-md bg-warning-500 px-1.5 py-0.5 text-[10px] font-bold uppercase text-white">
        Dữ liệu mock
      </span>
      <span className="text-theme-xs text-gray-600 dark:text-gray-400">
        Chưa nối API của Đức. <strong>Phải gỡ trước khi demo</strong> — đổi{" "}
        <code>src/lib/api/index.ts</code>.
      </span>
    </div>
  );
}
