export interface SparklineProps {
  /** Dãy số theo thời gian, cũ → mới. Cần tối thiểu 2 điểm. */
  data: number[];
  /** Màu đường — nhận CSS color, mặc định theo màu chữ cha (currentColor). */
  color?: string;
  /** Tô nền dưới đường. */
  fill?: boolean;
  /** Chấm ở điểm cuối — đánh dấu "hiện tại". */
  showLastDot?: boolean;
  width?: number;
  height?: number;
  className?: string;
}

/**
 * Sparkline SVG thuần — không kéo thêm lib chart nào.
 *
 * Vì sao không dùng ApexCharts: đây là hình trang trí bên trong một con số,
 * không phải biểu đồ để đọc giá trị. ApexCharts cho việc này là ~100KB JS,
 * bắt "use client", và không render được ở server.
 *
 * Không có trục, không có tooltip — CỐ Ý. Sparkline chỉ trả lời "đang lên hay
 * đang xuống"; muốn đọc số thì đã có con số to ngay cạnh.
 */
export default function Sparkline({
  data,
  color = "currentColor",
  fill = true,
  showLastDot = true,
  width = 96,
  height = 40,
  className = "",
}: SparklineProps) {
  if (data.length < 2) return null;

  const pad = 3; // chừa chỗ cho nét vẽ và chấm cuối khỏi bị cắt
  const min = Math.min(...data);
  const max = Math.max(...data);
  /* Dãy phẳng (max === min) thì range = 0 → chia cho 0 ra NaN và path biến mất.
     Ép về 1 để đường nằm giữa khung. */
  const range = max - min || 1;

  const pts = data.map((v, i) => {
    const x = pad + (i / (data.length - 1)) * (width - pad * 2);
    const y = pad + (1 - (v - min) / range) * (height - pad * 2);
    return [x, y] as const;
  });

  /* Làm mượt bằng Catmull-Rom → bezier. Nối thẳng thì gãy khúc, trông như
     răng cưa ở cỡ nhỏ này. */
  const d = pts.reduce((acc, [x, y], i, a) => {
    if (i === 0) return `M ${x} ${y}`;
    const [px, py] = a[i - 1];
    const [ppx, ppy] = a[i - 2] ?? a[i - 1];
    const [nx, ny] = a[i + 1] ?? a[i];
    const c1x = px + (x - ppx) / 6;
    const c1y = py + (y - ppy) / 6;
    const c2x = x - (nx - px) / 6;
    const c2y = y - (ny - py) / 6;
    return `${acc} C ${c1x} ${c1y}, ${c2x} ${c2y}, ${x} ${y}`;
  }, "");

  const [lastX, lastY] = pts[pts.length - 1];
  const areaD = `${d} L ${lastX} ${height} L ${pts[0][0]} ${height} Z`;
  const gid = `spark-${data.join("-")}-${width}`;

  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      className={className}
      /* Hình trang trí — số liệu thật nằm ở con số bên cạnh, nên ẩn khỏi
         screen reader thay vì đọc ra một mớ toạ độ vô nghĩa. */
      aria-hidden="true"
      focusable="false"
    >
      {fill && (
        <>
          <defs>
            <linearGradient id={gid} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={color} stopOpacity="0.18" />
              <stop offset="100%" stopColor={color} stopOpacity="0" />
            </linearGradient>
          </defs>
          <path d={areaD} fill={`url(#${gid})`} />
        </>
      )}
      <path
        d={d}
        fill="none"
        stroke={color}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {showLastDot && (
        <circle cx={lastX} cy={lastY} r="3" fill={color} stroke="white" strokeWidth="1.5" />
      )}
    </svg>
  );
}
