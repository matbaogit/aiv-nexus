"use client";

import { useEffect, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import {
  api,
  type PulseResponse,
  type RepositorySnapshot,
  type RiskLevel,
  type TaskStatus,
} from "@/lib/api";
import {
  RISK_LABEL,
  RISK_ORDER,
  SOURCE_TYPE_LABEL,
  TASK_STATUS_LABEL,
} from "@/lib/wording";
import { CHART_COLORS } from "@/lib/chart-palette";
import type { ApexOptions } from "apexcharts";
import MockBadge from "@/components/common/MockBadge";
import EventBanner from "@/components/common/EventBanner";
import KpiStrip from "../pulse/KpiStrip";
import { Card, CardBody, CardHeader } from "@/components/ui/card/Card";
import Badge from "@/components/ui/badge/Badge";

/* ApexCharts đọc window → chỉ client, tải động (ssr:false) tránh vỡ SSR. */
const Chart = dynamic(() => import("react-apexcharts"), { ssr: false });

const RISK_TONE: Record<RiskLevel, "error" | "warning" | "light"> = {
  high: "error",
  at_risk: "warning",
  watch: "light",
};
const WATCH_HEX = "#98a2b3"; // gray-400 — token "watch" (ApexCharts cần hex)

const STATUS_ORDER: TaskStatus[] = ["todo", "in_progress", "blocked", "done"];
const STATUS_HEX: Record<TaskStatus, string> = {
  todo: WATCH_HEX,
  in_progress: CHART_COLORS.brand,
  blocked: CHART_COLORS.error,
  done: CHART_COLORS.success,
};

const fmtDate = (iso: string) => new Date(iso).toLocaleDateString("vi-VN");

function StatTile({ label, value }: { label: string; value: number }) {
  return (
    <Card
      className="transition-all duration-200 shadow-theme-sm hover:shadow-theme-md dark:!bg-gray-900/60 dark:!backdrop-blur-md aiv-card-sheen"
      style={{
        background: "linear-gradient(90deg, #FFF 0%, rgba(243, 238, 255, 0.60) 100%)",
        backdropFilter: "blur(20px)",
      }}
    >
      <CardBody className="px-5 py-4">
        <p className="text-theme-xs font-bold uppercase tracking-wider text-gray-400 dark:text-gray-400">
          {label}
        </p>
        <p className="mt-1.5 text-2xl font-bold tabular-nums text-gray-800 dark:text-white/90">
          {value}
        </p>
      </CardBody>
    </Card>
  );
}

/**
 * Màn Tổng quan vận hành — KPI + phân bố rủi ro + tiến độ việc + top rủi ro +
 * hoạt động gần đây + mạng lưới nhân sự. TẤT CẢ số liệu suy từ DATA THẬT:
 * GET /pulse (risk_cards, counts) + GET /repository. Không hiện model/provider,
 * không ID thô, không biểu đồ bịa (BA-D-012 · LD-D-008).
 */
export default function DashboardView() {
  const [pulse, setPulse] = useState<PulseResponse | null>(null);
  const [repo, setRepo] = useState<RepositorySnapshot | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    setError(null);
    try {
      const [p, r] = await Promise.all([api.pulse(), api.repository()]);
      setPulse(p);
      setRepo(r);
    } catch (e) {
      console.error(e); // giữ lỗi gốc để debug, KHÔNG hiện ra người dùng
      setError("Không tải được tổng quan, thử lại giúp mình nhé.");
    }
  };
  useEffect(() => {
    void load();
  }, []);

  const m = useMemo(() => {
    if (!pulse || !repo) return null;
    const riskByLevel: Record<RiskLevel, number> = { high: 0, at_risk: 0, watch: 0 };
    for (const c of pulse.risk_cards) riskByLevel[c.level]++;
    const statusByKey: Record<TaskStatus, number> = {
      todo: 0,
      in_progress: 0,
      blocked: 0,
      done: 0,
    };
    for (const t of repo.tasks) statusByKey[t.status]++;
    return {
      riskByLevel,
      statusByKey,
      counts: {
        documents: repo.documents.length,
        tasks_done: statusByKey.done,
        tasks_total: repo.tasks.length,
        blockers_active: repo.blockers.filter((b) => !b.resolved).length,
      },
      recentDocs: [...repo.documents]
        .sort((a, b) => (a.created_at < b.created_at ? 1 : -1))
        .slice(0, 5),
      topRisks: pulse.risk_cards.slice(0, 5),
      depCount: repo.dependencies.length,
    };
  }, [pulse, repo]);

  const totalRisk = m ? RISK_ORDER.reduce((s, l) => s + m.riskByLevel[l], 0) : 0;
  const totalTasks = m?.counts.tasks_total ?? 0;

  const donutOptions: ApexOptions = {
    chart: { fontFamily: "Inter, sans-serif" },
    labels: RISK_ORDER.map((l) => RISK_LABEL[l]),
    colors: [CHART_COLORS.error, CHART_COLORS.warning, WATCH_HEX],
    legend: { position: "bottom", fontFamily: "Inter, sans-serif" },
    dataLabels: { enabled: false },
    stroke: { width: 0 },
    plotOptions: {
      pie: {
        donut: {
          size: "70%",
          labels: {
            show: true,
            total: {
              show: true,
              label: "Tổng",
              fontFamily: "Inter, sans-serif",
              formatter: () => String(totalRisk),
            },
          },
        },
      },
    },
  };

  const barOptions: ApexOptions = {
    chart: {
      fontFamily: "Inter, sans-serif",
      toolbar: { show: false },
    },
    plotOptions: {
      bar: {
        horizontal: true,
        distributed: true,
        borderRadius: 4,
        barHeight: "55%",
      },
    },
    colors: [WATCH_HEX, CHART_COLORS.brand, CHART_COLORS.error, CHART_COLORS.success],
    dataLabels: {
      enabled: true,
      formatter: (val) => String(val),
    },
    xaxis: {
      categories: STATUS_ORDER.map((s) => TASK_STATUS_LABEL[s]),
      labels: {
        show: true,
        style: { fontFamily: "Inter, sans-serif" },
      },
      axisBorder: { show: false },
      axisTicks: { show: false },
    },
    yaxis: {
      labels: {
        show: true,
        style: {
          fontFamily: "Inter, sans-serif",
          fontWeight: 600,
        },
      },
    },
    grid: {
      show: true,
      borderColor: "#f1f1f1",
      xaxis: { lines: { show: true } },
      yaxis: { lines: { show: false } },
    },
    legend: { show: false },
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-theme-xl font-bold text-gray-800 dark:text-white/90">
          Tổng quan vận hành
        </h1>
        <p className="mt-1.5 text-theme-xs text-gray-500 dark:text-gray-400">
          Bức tranh nhanh về rủi ro, tiến độ và hoạt động — tổng hợp từ dữ liệu
          đã lưu, không phải AI đoán.
        </p>
      </div>

      <MockBadge />

      {/* IA 18/07 đêm: manager cũng thấy context sự kiện (scope MỘT dự án) — cùng banner với vai volunteer */}
      <EventBanner />

      {error && (
        <div className="rounded-xl border border-error-500/40 bg-error-50 px-4 py-2.5 text-theme-sm text-gray-700 dark:bg-error-500/10 dark:text-gray-300">
          {error}{" "}
          <button type="button" onClick={() => void load()} className="text-brand-500 underline">
            Tải lại
          </button>
        </div>
      )}

      {!m ? (
        <Card>
          <CardBody className="py-16 text-center text-theme-sm text-gray-500 dark:text-gray-400">
            Đang tải tổng quan…
          </CardBody>
        </Card>
      ) : (
        <>
          {/* A — KPI strip (tái dùng từ Pulse) */}
          <KpiStrip counts={m.counts} risks={pulse!.risk_cards.length} />

          {/* B — donut rủi ro · C — tiến độ việc */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <Card
              className="transition-all duration-200 shadow-theme-sm hover:shadow-theme-md dark:!bg-gray-900/60 dark:!backdrop-blur-md aiv-card-sheen"
              style={{
                background: "linear-gradient(90deg, #FFF 0%, rgba(243, 238, 255, 0.60) 100%)",
                backdropFilter: "blur(20px)",
              }}
            >
              <CardHeader title="Phân bố rủi ro" desc="Theo luật R01–R07, có bằng chứng" />
              <CardBody>
                {totalRisk === 0 ? (
                  <p className="py-10 text-center text-theme-sm text-gray-500 dark:text-gray-400">
                    Chưa có rủi ro nào — mọi thứ trong tầm kiểm soát.
                  </p>
                ) : (
                  <Chart
                    type="donut"
                    height={260}
                    options={donutOptions}
                    series={RISK_ORDER.map((l) => m.riskByLevel[l])}
                  />
                )}
              </CardBody>
            </Card>

            <Card
              className="transition-all duration-200 shadow-theme-sm hover:shadow-theme-md dark:!bg-gray-900/60 dark:!backdrop-blur-md aiv-card-sheen"
              style={{
                background: "linear-gradient(90deg, #FFF 0%, rgba(243, 238, 255, 0.60) 100%)",
                backdropFilter: "blur(20px)",
              }}
            >
              <CardHeader title="Tiến độ công việc" desc={`${totalTasks} đầu việc đã lưu`} />
              <CardBody>
                {totalTasks === 0 ? (
                  <p className="py-10 text-center text-theme-sm text-gray-500 dark:text-gray-400">
                    Chưa có đầu việc nào.
                  </p>
                ) : (
                  <Chart
                    type="bar"
                    height={260}
                    options={barOptions}
                    series={[
                      {
                        name: "Số lượng",
                        data: STATUS_ORDER.map((s) => m.statusByKey[s]),
                      },
                    ]}
                  />
                )}
              </CardBody>
            </Card>
          </div>

          {/* D — top rủi ro (rộng) · F — cập nhật gần đây */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            <Card
              className="lg:col-span-2 transition-all duration-200 shadow-theme-sm hover:shadow-theme-md dark:!bg-gray-900/60 dark:!backdrop-blur-md aiv-card-sheen"
              style={{
                background: "linear-gradient(90deg, #FFF 0%, rgba(243, 238, 255, 0.60) 100%)",
                backdropFilter: "blur(20px)",
              }}
            >
              <CardHeader
                title="Rủi ro cần xử lý"
                action={
                  <Link href="/pulse" className="text-theme-sm font-medium text-brand-500 hover:underline">
                    Xem tất cả →
                  </Link>
                }
              />
              <CardBody className="space-y-3">
                {m.topRisks.length === 0 ? (
                  <p className="py-6 text-center text-theme-sm text-gray-500 dark:text-gray-400">
                    Không có rủi ro nào cần xử lý gấp.
                  </p>
                ) : (
                  m.topRisks.map((c) => (
                    <div
                      key={`${c.item_kind}-${c.item_id}`}
                      className="flex items-start justify-between gap-3 rounded-xl border border-gray-100/80 bg-white/40 p-3.5 dark:border-gray-800/80 dark:bg-white/[0.01] hover:bg-white/80 dark:hover:bg-white/[0.03] transition-all"
                    >
                      <div className="min-w-0">
                        <p className="text-theme-sm font-semibold text-gray-800 dark:text-white/90 leading-snug">{c.title}</p>
                        {c.suggested_action && (
                          <p className="mt-0.5 text-theme-xs text-gray-500 dark:text-gray-400">
                            Gợi ý: {c.suggested_action}
                          </p>
                        )}
                      </div>
                      <Badge color={RISK_TONE[c.level]} variant="light" size="sm">
                        {RISK_LABEL[c.level]}
                      </Badge>
                    </div>
                  ))
                )}
              </CardBody>
            </Card>

            <Card
              className="transition-all duration-200 shadow-theme-sm hover:shadow-theme-md dark:!bg-gray-900/60 dark:!backdrop-blur-md aiv-card-sheen"
              style={{
                background: "linear-gradient(90deg, #FFF 0%, rgba(243, 238, 255, 0.60) 100%)",
                backdropFilter: "blur(20px)",
              }}
            >
              <CardHeader title="Cập nhật gần đây" />
              <CardBody className="space-y-3">
                {m.recentDocs.length === 0 ? (
                  <p className="py-6 text-center text-theme-sm text-gray-500 dark:text-gray-400">
                    Chưa có cập nhật nào.
                  </p>
                ) : (
                  m.recentDocs.map((d) => (
                    <div
                      key={d.id}
                      className="border-l-2 border-brand-500/30 pl-3.5 py-1.5 hover:border-brand-500 transition-all"
                    >
                      <div className="flex items-center gap-2">
                        <Badge color="primary" variant="light" size="sm">
                          {SOURCE_TYPE_LABEL[d.type]}
                        </Badge>
                        <span className="text-theme-xs text-gray-400">{fmtDate(d.created_at)}</span>
                      </div>
                      <p className="mt-1 line-clamp-1 text-theme-sm font-medium text-gray-700 dark:text-gray-300">
                        {d.title}
                      </p>
                    </div>
                  ))
                )}
              </CardBody>
            </Card>
          </div>

          {/* G — mạng lưới nhân sự */}
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
            <StatTile label="Nhân sự được nhắc" value={repo!.persons.length} />
            <StatTile label="Nhóm" value={repo!.teams.length} />
            <StatTile label="Mối phụ thuộc" value={m.depCount} />
          </div>
        </>
      )}
    </div>
  );
}
