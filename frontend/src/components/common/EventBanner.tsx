"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { Card, CardBody } from "@/components/ui/card/Card";

/** Banner "Sự kiện đang chạy" DÙNG CHUNG 2 vai (Lead chốt 18/07 đêm — scope MỘT dự án
    duy nhất, không có chức năng tạo/chọn project): context tĩnh theo docs/"Bối cảnh
    demo thực tế" + KPI sống từ GET /pulse counts (fail-soft ẩn số). */
export default function EventBanner() {
  const [counts, setCounts] = useState<{
    tasks_done: number;
    tasks_total: number;
    blockers_active: number;
  } | null>(null);

  useEffect(() => {
    api
      .pulse()
      .then((p) => setCounts(p.counts ?? null))
      .catch(() => setCounts(null));
  }, []);

  // Đếm tới D-Day VAIC 2026 (mốc công khai website vietnamaichallenge.com: 17–19/07).
  const daysLeft = Math.max(
    0,
    Math.ceil((new Date("2026-07-19").getTime() - Date.now()) / 86400000),
  );

  return (
    <Card
      style={{
        background: "var(--gradient-secondary-text)",
      }}
      className="border-brand-500/30"
    >
      <CardBody>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-theme-xs font-semibold uppercase tracking-wider text-brand-200">
              Sự kiện đang chạy
            </p>
            <p className="mt-0.5 text-theme-sm font-bold text-white">
              Vietnam AI Innovation Challenge 2026 — Hà Nội
            </p>
            <p className="text-theme-xs text-white/60">
              D-Day 17–19/07/2026 · FPT Tower, Cầu Giấy · đội 2–6 người · miễn phí
            </p>
          </div>
          <div className="flex gap-5 text-center">
            <div>
              <p className="text-theme-lg font-bold text-white">
                {daysLeft}
              </p>
              <p className="text-theme-xs text-white/60">ngày tới D-Day</p>
            </div>
            <div>
              <p className="text-theme-lg font-bold text-white">
                {counts ? `${counts.tasks_done}/${counts.tasks_total}` : "—"}
              </p>
              <p className="text-theme-xs text-white/60">việc đã xong</p>
            </div>
            <div>
              <p className="text-theme-lg font-bold text-white">
                {counts ? counts.blockers_active : "—"}
              </p>
              <p className="text-theme-xs text-white/60">điểm nghẽn</p>
            </div>
          </div>
        </div>
      </CardBody>
    </Card>
  );
}
