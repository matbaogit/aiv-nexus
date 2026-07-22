import type { Metadata } from "next";
import DashboardView from "./DashboardView";

export const metadata: Metadata = {
  title: "Tổng quan · AIV Nexus",
};

/** Màn Tổng quan vận hành — server wrapper mỏng, nội dung ở DashboardView
 *  (client: fetch GET /pulse + /repository, chart ApexCharts). */
export default function DashboardPage() {
  return <DashboardView />;
}
