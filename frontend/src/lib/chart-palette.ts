/**
 * Bảng màu cho chart — ĐIỂM NGOẠI LỆ DUY NHẤT của design system.
 *
 * ApexCharts nhận màu qua JS option, không đọc được CSS var, nên token buộc
 * phải mirror ra hex literal ở đây. Chấp nhận, nhưng gom về MỘT chỗ:
 * đổi brand thì sửa đúng file này, không phải đi lùng hex trong từng chart.
 *
 * ⚠ Giá trị phải khớp --color-brand-* trong app/globals.css.
 */

export const CHART_COLORS = {
  /** --color-brand-500 */
  brand: "#723ceb",
  /** --color-brand-300 */
  brandLight: "#c3a6fa",
  /** --color-success-500 */
  success: "#12b76a",
  /** --color-warning-500 */
  warning: "#f79009",
  /** --color-error-500 */
  error: "#f04438",
} as const;

/** Dãy màu mặc định cho chart nhiều series. */
export const CHART_SERIES_COLORS = [
  CHART_COLORS.brand,
  CHART_COLORS.brandLight,
];
