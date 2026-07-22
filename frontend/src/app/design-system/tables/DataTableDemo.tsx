"use client";

import { useState } from "react";
import DataTable, { type Column } from "@/components/ui/table/DataTable";
import Badge from "@/components/ui/badge/Badge";
import Button from "@/components/ui/button/Button";
import { TrashBinIcon, DownloadIcon, PlusIcon } from "@/icons";

type Item = {
  id: string;
  status: "confirmed" | "review" | "clarify";
  field: string;
  value: string;
  source: string;
  version: number;
  at: string;
};

const STATUS: Record<Item["status"], { label: string; tone: "success" | "warning" | "error" }> = {
  confirmed: { label: "Đã xác nhận", tone: "success" },
  review: { label: "Cần xem lại", tone: "warning" },
  clarify: { label: "Cần làm rõ", tone: "error" },
};

const ROWS: Item[] = [
  { id: "clm-1", status: "confirmed", field: "Hạn poster", value: "20/07/2026", source: "Update — Design", version: 3, at: "17/07 14:20" },
  { id: "clm-2", status: "confirmed", field: "Hạn gửi file cho nhà in", value: "25/07/2026", source: "Update — Operations", version: 3, at: "17/07 14:22" },
  { id: "clm-3", status: "review", field: "Địa điểm", value: "Hội trường B (120 chỗ)", source: "Update — Operations", version: 2, at: "17/07 14:25" },
  { id: "clm-4", status: "review", field: "Địa điểm", value: "Hội trường A (150 chỗ)", source: "Biên bản họp tuần", version: 2, at: "17/07 14:25" },
  { id: "clm-5", status: "clarify", field: "Tiến độ poster", value: "Sắp xong", source: "Update — Design", version: 1, at: "17/07 14:30" },
  { id: "clm-6", status: "confirmed", field: "Sức chứa", value: "120", source: "Update — Operations", version: 3, at: "17/07 14:31" },
  { id: "clm-7", status: "review", field: "Ngày workshop", value: "15/08/2026", source: "Biên bản họp tuần", version: 1, at: "17/07 14:33" },
  { id: "clm-8", status: "clarify", field: "Ngân sách", value: "—", source: "—", version: 0, at: "17/07 14:35" },
];

const COLUMNS: Column<Item>[] = [
  {
    key: "status",
    header: "Tình trạng",
    width: 140,
    minWidth: 110,
    sortable: true,
    hideable: false,
    render: (r) => (
      <Badge color={STATUS[r.status].tone} size="sm">
        {STATUS[r.status].label}
      </Badge>
    ),
  },
  { key: "field", header: "Mục", width: 190, minWidth: 120, sortable: true },
  { key: "value", header: "Giá trị", width: 200, minWidth: 120 },
  { key: "source", header: "Nguồn", width: 180, minWidth: 120, sortable: true },
  {
    key: "version",
    header: "Phiên bản",
    width: 110,
    minWidth: 90,
    align: "right",
    sortable: true,
  },
  { key: "at", header: "Lúc", width: 130, minWidth: 100, sortable: true },
];

export default function DataTableDemo() {
  const [log, setLog] = useState<string | null>(null);

  return (
    <div className="w-full space-y-3">
      <DataTable
        columns={COLUMNS}
        rows={ROWS}
        rowKey={(r) => r.id}
        selectable
        bulkActions={(ids) => (
          <>
            <Button
              size="sm"
              variant="outline"
              startIcon={<DownloadIcon />}
              onClick={() => setLog(`Xuất ${ids.length} dòng`)}
            >
              Xuất
            </Button>
            <Button
              size="sm"
              variant="danger"
              startIcon={<TrashBinIcon />}
              onClick={() => setLog(`Xoá ${ids.length} dòng: ${ids.join(", ")}`)}
            >
              Xoá
            </Button>
          </>
        )}
        toolbar={
          <Button size="sm" startIcon={<PlusIcon />} onClick={() => setLog("Tạo mới")}>
            Tạo mới
          </Button>
        }
        empty="Chưa có mục nào."
      />
      {log && (
        <p className="text-theme-xs text-gray-500">{log} — demo, chưa nối API.</p>
      )}
    </div>
  );
}
