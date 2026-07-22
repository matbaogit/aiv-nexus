"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import Badge from "@/components/ui/badge/Badge";
import {
  Table,
  TableBody,
  TableCell,
  TableEmpty,
  TableHeader,
  TableRow,
  TableWrap,
} from "@/components/ui/table";

/**
 * UI-UPGRADE B6 (mockup AIExtractor 877-940, [nam] soạn sẵn — Tú chèn 1 dòng cuối Inbox):
 *   <AuditTrail />
 * Bảng "Nhật ký hệ thống" từ GET /audit (append-only). Collapse mặc định; lỗi fetch không
 * phá trang (chỉ 1 dòng chữ); giới hạn 20 dòng.
 */

const EVENT_VN: Record<string, { label: string; tone: "primary" | "success" | "warning" | "error" | "light" }> = {
  source_created: { label: "Tiếp nhận nguồn", tone: "primary" },
  extraction_run: { label: "AI trích xuất", tone: "primary" },
  extraction_confirmed: { label: "Tự động lưu", tone: "success" },
  extraction_failed: { label: "Trích xuất lỗi", tone: "error" },
  record_updated: { label: "Hậu kiểm: sửa", tone: "warning" },
  record_deleted: { label: "Hậu kiểm: gỡ", tone: "warning" },
  action_created: { label: "Giao follow-up", tone: "success" },
  search_answered: { label: "Tra cứu", tone: "light" },
  seed_loaded: { label: "Nạp dữ liệu mẫu", tone: "light" },
  blocker_auto_merged: { label: "Gộp blocker trùng", tone: "primary" },
  blocker_task_linked: { label: "AI nối blocker↔việc", tone: "primary" },
  person_auto_created: { label: "Ghi nhận nhân sự", tone: "light" },
  team_auto_created: { label: "Ghi nhận nhóm", tone: "light" },
};

type Row = { id: string; event: string; detail: string; created_at: string };

export default function AuditTrail({
  isOpen,
  onClose,
}: {
  isOpen?: boolean;
  onClose?: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [rows, setRows] = useState<Row[] | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    if (isOpen !== undefined) {
      setOpen(isOpen);
    }
  }, [isOpen]);

  const handleToggle = () => {
    if (isOpen !== undefined) {
      if (open) {
        onClose?.();
      }
    } else {
      setOpen((v) => !v);
    }
  };

  useEffect(() => {
    if (!open || rows !== null) return;
    api
      .audit()
      .then(setRows)
      .catch(() => setError(true));
  }, [open, rows]);

  const fmt = (iso: string) =>
    new Date(iso).toLocaleString("vi-VN", { hour: "2-digit", minute: "2-digit", day: "2-digit", month: "2-digit" });

  return (
    <div className="border-t border-gray-100 pt-4 dark:border-gray-800">
      <button
        type="button"
        onClick={handleToggle}
        aria-expanded={open}
        className="inline-flex items-center gap-2 text-theme-sm font-semibold text-gray-700 transition-colors hover:text-brand-600 dark:text-gray-300 dark:hover:text-brand-400"
      >
        <svg className={`h-4 w-4 transition-transform ${open ? "rotate-90" : ""}`} viewBox="0 0 20 20" fill="none">
          <path d="M7.5 5 12.5 10 7.5 15" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        Nhật ký hệ thống
      </button>

      {open && (
        <div className="mt-3">
          {error && (
            <p className="text-theme-xs text-gray-500 dark:text-gray-400">
              Chưa tải được nhật ký, thử lại sau nhé.
            </p>
          )}
          {!error && rows === null && (
            <p className="text-theme-xs text-gray-400">Đang tải nhật ký…</p>
          )}
          {!error && rows !== null && (
            <TableWrap>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableCell isHeader>Lúc</TableCell>
                    <TableCell isHeader>Hành động</TableCell>
                    <TableCell isHeader>Chi tiết</TableCell>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {rows.length === 0 ? (
                    <TableEmpty colSpan={3}>Chưa có hoạt động nào.</TableEmpty>
                  ) : (
                    rows.slice(0, 20).map((r) => {
                      const ev = EVENT_VN[r.event] ?? { label: r.event, tone: "light" as const };
                      return (
                        <TableRow key={r.id}>
                          <TableCell className="whitespace-nowrap text-gray-500 dark:text-gray-400">
                            {fmt(r.created_at)}
                          </TableCell>
                          <TableCell>
                            <Badge color={ev.tone} variant="light" size="sm">
                              {ev.label}
                            </Badge>
                          </TableCell>
                          <TableCell className="max-w-[340px] truncate text-gray-500 dark:text-gray-400">
                            {r.detail}
                          </TableCell>
                        </TableRow>
                      );
                    })
                  )}
                </TableBody>
              </Table>
            </TableWrap>
          )}
        </div>
      )}
    </div>
  );
}
