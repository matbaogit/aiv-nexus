"use client";

import { useState } from "react";
import Alert from "@/components/ui/alert/Alert";
import Button from "@/components/ui/button/Button";

/** Đóng được thật — không phải nút ✕ trang trí. */
export function DismissibleDemo() {
  const [open, setOpen] = useState(true);

  return (
    <div className="w-full">
      {open ? (
        <Alert
          variant="success"
          title="Đã ghi vào dữ liệu tổ chức"
          description="3 item đã được xác nhận và ghi kèm audit log."
          onClose={() => setOpen(false)}
        />
      ) : (
        <div className="flex items-center gap-3 rounded-2xl border border-dashed border-gray-300 p-4 dark:border-gray-700">
          <span className="text-theme-sm text-gray-400">Đã đóng.</span>
          <Button size="sm" variant="outline" onClick={() => setOpen(true)}>
            Hiện lại
          </Button>
        </div>
      )}
    </div>
  );
}

export function ActionsDemo() {
  const [log, setLog] = useState<string | null>(null);

  return (
    <div className="w-full space-y-3">
      <Alert
        variant="error"
        title="Không tách được update"
        description="Gọi AI thất bại. Kiểm tra kết nối rồi thử lại."
        actions={[
          { label: "Thử lại", primary: true, onClick: () => setLog("Đã bấm “Thử lại”") },
          { label: "Bỏ qua", onClick: () => setLog("Đã bấm “Bỏ qua”") },
        ]}
        onClose={() => setLog("Đã đóng")}
      />
      {log && (
        <p className="text-theme-xs text-gray-400">
          {log} — demo, chưa nối API.
        </p>
      )}
    </div>
  );
}
