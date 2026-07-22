"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";

export interface Column<T> {
  key: string;
  header: string;
  /** Vẽ ô. Không có thì lấy thẳng row[key]. */
  render?: (row: T) => ReactNode;
  width?: number;
  minWidth?: number;
  align?: "left" | "right";
  sortable?: boolean;
  /** Giá trị dùng để sắp xếp. Không có thì lấy row[key]. */
  sortValue?: (row: T) => string | number;
  /** Người dùng ẩn/hiện được cột này không. */
  hideable?: boolean;
}

export interface DataTableProps<T> {
  columns: Column<T>[];
  rows: T[];
  rowKey: (row: T) => string;
  /** Bật cột checkbox + thanh hành động hàng loạt. */
  selectable?: boolean;
  /** Hiện khi có dòng được chọn. Nhận danh sách id. */
  bulkActions?: (selectedIds: string[]) => ReactNode;
  /** Nút bên phải thanh công cụ: Import, Tạo mới… */
  toolbar?: ReactNode;
  pageSizes?: number[];
  empty?: ReactNode;
}

type Sort = { key: string; dir: "asc" | "desc" } | null;

/**
 * Bảng dữ liệu đầy đủ: chọn dòng · sắp xếp · kéo giãn cột · ẩn cột · phân trang.
 *
 * Vì sao KHÔNG dùng TanStack Table: bộ này cần đúng 5 tính năng trên, và tự
 * viết hết là ~250 dòng. Kéo thêm một lib bảng vào là +14KB, thêm một API phải
 * học, và vẫn phải tự style toàn bộ. Khi nào cần group / pin / virtual scroll
 * thì hãy đổi — lúc đó lib mới đáng.
 *
 * <Table> thường vẫn giữ nguyên và nên dùng cho bảng chỉ để đọc. Cái này chỉ
 * dành cho bảng có thao tác.
 */
export default function DataTable<T>({
  columns,
  rows,
  rowKey,
  selectable = false,
  bulkActions,
  toolbar,
  pageSizes = [5, 10, 20],
  empty = "Không có dữ liệu.",
}: DataTableProps<T>) {
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [sort, setSort] = useState<Sort>(null);
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(pageSizes[0]);
  const [hidden, setHidden] = useState<Set<string>>(new Set());
  const [widths, setWidths] = useState<Record<string, number>>(() =>
    Object.fromEntries(columns.map((c) => [c.key, c.width ?? 160])),
  );
  const [colMenu, setColMenu] = useState(false);

  const visibleCols = useMemo(
    () => columns.filter((c) => !hidden.has(c.key)),
    [columns, hidden],
  );

  /* ── Sắp xếp ─────────────────────────────────────────────────── */
  const sorted = useMemo(() => {
    if (!sort) return rows;
    const col = columns.find((c) => c.key === sort.key);
    if (!col) return rows;
    const val = (r: T) =>
      col.sortValue?.(r) ?? (r as Record<string, unknown>)[col.key];
    /* Sao chép trước khi sort — sort() sửa TẠI CHỖ, không copy thì nó ghi đè
       mảng rows của component cha. */
    return [...rows].sort((a, b) => {
      const x = val(a) as string | number;
      const y = val(b) as string | number;
      if (x === y) return 0;
      const r = x > y ? 1 : -1;
      return sort.dir === "asc" ? r : -r;
    });
  }, [rows, sort, columns]);

  /* ── Phân trang ──────────────────────────────────────────────── */
  const pageCount = Math.max(1, Math.ceil(sorted.length / pageSize));
  /* Xoá dòng hoặc đổi pageSize có thể làm trang hiện tại vượt quá số trang →
     bảng trắng trơn mà người dùng không hiểu vì sao. Kéo về trang cuối. */
  useEffect(() => {
    if (page > pageCount - 1) setPage(pageCount - 1);
  }, [page, pageCount]);

  const pageRows = sorted.slice(page * pageSize, page * pageSize + pageSize);

  /* ── Chọn dòng ───────────────────────────────────────────────── */
  const pageIds = pageRows.map(rowKey);
  const allOnPage = pageIds.length > 0 && pageIds.every((id) => selected.has(id));
  const someOnPage = pageIds.some((id) => selected.has(id));

  const toggleAll = () => {
    setSelected((prev) => {
      const next = new Set(prev);
      /* Chỉ tác động TRANG HIỆN TẠI. "Chọn tất cả" mà quét cả 500 dòng ở các
         trang chưa xem là kiểu gì cũng có người xoá nhầm. */
      if (allOnPage) pageIds.forEach((id) => next.delete(id));
      else pageIds.forEach((id) => next.add(id));
      return next;
    });
  };

  /* ── Kéo giãn cột ────────────────────────────────────────────── */
  const drag = useRef<{ key: string; startX: number; startW: number } | null>(
    null,
  );

  const onDragStart = (key: string, e: React.PointerEvent) => {
    e.preventDefault();
    drag.current = { key, startX: e.clientX, startW: widths[key] ?? 160 };
    /* Bắt con trỏ: kéo nhanh ra ngoài header vẫn giữ được sự kiện. Không có
       nó thì chuột rời phần tử là mất luôn, cột kẹt nửa chừng. */
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
  };

  const onDragMove = useCallback(
    (e: PointerEvent) => {
      const d = drag.current;
      if (!d) return;
      const col = columns.find((c) => c.key === d.key);
      const min = col?.minWidth ?? 80;
      // Chặn dưới: cột co về 0 là header biến mất, không kéo lại được nữa.
      setWidths((w) => ({
        ...w,
        [d.key]: Math.max(min, d.startW + (e.clientX - d.startX)),
      }));
    },
    [columns],
  );

  useEffect(() => {
    const up = () => {
      drag.current = null;
    };
    window.addEventListener("pointermove", onDragMove);
    window.addEventListener("pointerup", up);
    return () => {
      window.removeEventListener("pointermove", onDragMove);
      window.removeEventListener("pointerup", up);
    };
  }, [onDragMove]);

  /* Bàn phím cũng phải giãn được cột — kéo chuột là thao tác KHÔNG thể làm
     bằng bàn phím, nên thiếu cái này là tính năng chỉ dành cho người dùng chuột. */
  const onHandleKey = (key: string, e: React.KeyboardEvent) => {
    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
    e.preventDefault();
    const col = columns.find((c) => c.key === key);
    const min = col?.minWidth ?? 80;
    const step = e.shiftKey ? 40 : 10;
    setWidths((w) => ({
      ...w,
      [key]: Math.max(min, (w[key] ?? 160) + (e.key === "ArrowRight" ? step : -step)),
    }));
  };

  const toggleSort = (key: string) =>
    setSort((s) =>
      s?.key !== key
        ? { key, dir: "asc" }
        : s.dir === "asc"
          ? { key, dir: "desc" }
          : null, // bấm lần 3 → bỏ sắp xếp, về thứ tự gốc
    );

  return (
    <div className="rounded-2xl border border-gray-200 dark:border-gray-800">
      {/* ── Thanh công cụ ─────────────────────────────────────── */}
      <div className="flex flex-wrap items-center gap-3 border-b border-gray-200 p-3 dark:border-gray-800">
        {selectable && selected.size > 0 ? (
          <>
            <span className="text-theme-sm font-medium text-gray-700 dark:text-gray-300">
              Đã chọn {selected.size}
            </span>
            {bulkActions?.([...selected])}
            <button
              type="button"
              onClick={() => setSelected(new Set())}
              className="rounded text-theme-sm text-gray-500 underline outline-hidden hover:text-gray-700 focus-visible:shadow-focus-ring"
            >
              Bỏ chọn
            </button>
          </>
        ) : (
          <span className="text-theme-sm text-gray-500">
            {sorted.length} dòng
          </span>
        )}

        <div className="relative ml-auto flex items-center gap-2">
          {/* Ẩn/hiện cột */}
          <button
            type="button"
            onClick={() => setColMenu((v) => !v)}
            aria-expanded={colMenu}
            className="dropdown-toggle rounded-lg border border-gray-200 px-3 py-1.5 text-theme-sm text-gray-600 outline-hidden hover:border-brand-500 hover:text-brand-500 focus-visible:shadow-focus-ring dark:border-gray-800 dark:text-gray-400"
          >
            Cột
          </button>
          {colMenu && (
            <>
              <div
                className="fixed inset-0 z-30"
                onClick={() => setColMenu(false)}
                aria-hidden="true"
              />
              <div className="absolute right-0 top-full z-40 mt-2 w-52 rounded-xl border border-gray-200 bg-white p-2 shadow-theme-lg dark:border-gray-800 dark:bg-gray-dark">
                {columns
                  .filter((c) => c.hideable !== false)
                  .map((c) => (
                    <label
                      key={c.key}
                      className="flex cursor-pointer items-center gap-3 rounded-lg px-3 py-2 text-theme-sm text-gray-700 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-white/[0.05]"
                    >
                      <input
                        type="checkbox"
                        checked={!hidden.has(c.key)}
                        onChange={() =>
                          setHidden((h) => {
                            const n = new Set(h);
                            // Không cho ẩn cột cuối cùng — bảng 0 cột là bảng chết.
                            if (n.has(c.key)) n.delete(c.key);
                            else if (visibleCols.length > 1) n.add(c.key);
                            return n;
                          })
                        }
                        className="h-4 w-4 rounded border-gray-300 accent-brand-500"
                      />
                      {c.header}
                    </label>
                  ))}
              </div>
            </>
          )}
          {toolbar}
        </div>
      </div>

      {/* ── Bảng ──────────────────────────────────────────────── */}
      <div className="overflow-x-auto">
        {/* table-fixed: bắt buộc để width của cột được tôn trọng. Không có nó
            thì trình duyệt tự chia lại và thao tác kéo giãn thành vô nghĩa. */}
        <table className="w-full table-fixed text-left text-theme-sm">
          <colgroup>
            {selectable && <col style={{ width: 44 }} />}
            {visibleCols.map((c) => (
              <col key={c.key} style={{ width: widths[c.key] ?? 160 }} />
            ))}
          </colgroup>

          <thead className="bg-gray-50 text-theme-xs uppercase text-gray-500 dark:bg-white/[0.03]">
            <tr>
              {selectable && (
                <th className="px-4 py-3">
                  <input
                    type="checkbox"
                    checked={allOnPage}
                    ref={(el) => {
                      // Trạng thái "một phần" — chọn vài dòng chứ không phải tất cả.
                      if (el) el.indeterminate = someOnPage && !allOnPage;
                    }}
                    onChange={toggleAll}
                    aria-label="Chọn tất cả dòng trên trang này"
                    className="h-4 w-4 rounded border-gray-300 accent-brand-500"
                  />
                </th>
              )}
              {visibleCols.map((c) => (
                <th
                  key={c.key}
                  aria-sort={
                    sort?.key === c.key
                      ? sort.dir === "asc"
                        ? "ascending"
                        : "descending"
                      : undefined
                  }
                  className="relative px-4 py-3 font-medium"
                >
                  <div
                    className={`flex items-center gap-1 ${
                      c.align === "right" ? "justify-end" : ""
                    }`}
                  >
                    {c.sortable ? (
                      <button
                        type="button"
                        onClick={() => toggleSort(c.key)}
                        className="rounded uppercase outline-hidden hover:text-gray-700 focus-visible:shadow-focus-ring dark:hover:text-gray-300"
                      >
                        {c.header}
                        <span className="ml-1 text-[10px]">
                          {sort?.key === c.key
                            ? sort.dir === "asc"
                              ? "▲"
                              : "▼"
                            : "↕"}
                        </span>
                      </button>
                    ) : (
                      <span className="truncate">{c.header}</span>
                    )}
                  </div>

                  {/* Tay nắm kéo giãn */}
                  <div
                    role="separator"
                    aria-orientation="vertical"
                    aria-label={`Giãn cột ${c.header}`}
                    tabIndex={0}
                    onPointerDown={(e) => onDragStart(c.key, e)}
                    onKeyDown={(e) => onHandleKey(c.key, e)}
                    className="absolute right-0 top-0 h-full w-1.5 cursor-col-resize touch-none select-none outline-hidden hover:bg-brand-500/40 focus-visible:bg-brand-500"
                  />
                </th>
              ))}
            </tr>
          </thead>

          <tbody>
            {pageRows.length === 0 ? (
              <tr>
                <td
                  colSpan={visibleCols.length + (selectable ? 1 : 0)}
                  className="px-4 py-10 text-center text-theme-sm text-gray-500"
                >
                  {empty}
                </td>
              </tr>
            ) : (
              pageRows.map((row) => {
                const id = rowKey(row);
                const isSel = selected.has(id);
                return (
                  <tr
                    key={id}
                    className={`border-t border-gray-100 dark:border-gray-800/60 ${
                      isSel ? "bg-brand-25 dark:bg-brand-500/10" : ""
                    }`}
                  >
                    {selectable && (
                      <td className="px-4 py-3">
                        <input
                          type="checkbox"
                          checked={isSel}
                          onChange={() =>
                            setSelected((s) => {
                              const n = new Set(s);
                              if (n.has(id)) n.delete(id);
                              else n.add(id);
                              return n;
                            })
                          }
                          aria-label={`Chọn dòng ${id}`}
                          className="h-4 w-4 rounded border-gray-300 accent-brand-500"
                        />
                      </td>
                    )}
                    {visibleCols.map((c) => (
                      <td
                        key={c.key}
                        className={`px-4 py-3 text-gray-700 dark:text-gray-300 ${
                          c.align === "right" ? "text-right" : ""
                        }`}
                      >
                        {/* truncate: cột bị kéo hẹp thì chữ phải cắt, không
                            được đẩy giãn cột ra — thế thì kéo làm gì. */}
                        <div className="truncate">
                          {c.render
                            ? c.render(row)
                            : String(
                                (row as Record<string, unknown>)[c.key] ?? "—",
                              )}
                        </div>
                      </td>
                    ))}
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* ── Phân trang ────────────────────────────────────────── */}
      <div className="flex flex-wrap items-center gap-3 border-t border-gray-200 p-3 dark:border-gray-800">
        <div className="flex items-center gap-1">
          {pageSizes.map((n) => (
            <button
              key={n}
              type="button"
              onClick={() => {
                setPageSize(n);
                setPage(0);
              }}
              aria-pressed={pageSize === n}
              className={`h-8 w-8 rounded-lg text-theme-sm outline-hidden focus-visible:shadow-focus-ring ${
                pageSize === n
                  ? "bg-brand-50 font-medium text-brand-600 dark:bg-brand-500/15 dark:text-brand-300"
                  : "text-gray-500 hover:bg-gray-100 dark:hover:bg-white/[0.05]"
              }`}
            >
              {n}
            </button>
          ))}
          <span className="ml-2 text-theme-xs text-gray-500">dòng/trang</span>
        </div>

        <div className="ml-auto flex items-center gap-1">
          <span className="mr-2 text-theme-xs text-gray-500">
            Số dòng: {sorted.length}
          </span>
          {Array.from({ length: pageCount }, (_, i) => (
            <button
              key={i}
              type="button"
              onClick={() => setPage(i)}
              aria-current={page === i ? "page" : undefined}
              className={`h-8 min-w-8 rounded-lg px-2 text-theme-sm outline-hidden focus-visible:shadow-focus-ring ${
                page === i
                  ? "bg-brand-500 font-medium text-white"
                  : "text-gray-500 hover:bg-gray-100 dark:hover:bg-white/[0.05]"
              }`}
            >
              {i + 1}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
