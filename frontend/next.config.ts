import path from "node:path";
import type { NextConfig } from "next";

/*
 * PORT — hai script CỐ Ý khác nhau (xem package.json):
 *   npm start (production, trong compose) → 8101  ← đúng phiếu 06_FE_TU.md
 *   npm run dev (chạy riêng trên máy)     → 8103
 *
 * docs/TASKS/00_OVERVIEW.md §Port: "chạy riêng thì tự offset trong dải,
 * CẤM bind 8100–8102". Để dev cũng bind 8101 là đụng đúng chỗ stack chung
 * đang dùng — cả đội mất FE mà không hiểu vì sao.
 * Chạy dev song song → lấy 8104–8109.
 */

/**
 * Một nguồn duy nhất cho svgr — dev (Turbopack) và build (webpack) phải khớp
 * nhau. Lệch cấu hình giữa hai chỗ là loại bug tệ nhất: dev nhìn ổn, build ra
 * lại khác, hoặc ngược lại.
 *
 * icon: true → width/height = "1em", giữ viewBox. Icon ăn theo font-size của
 * cha, và className kiểu "h-5 w-5" vẫn ghi đè được. Không có nó thì icon giữ
 * kích thước gốc — bộ này có 10 size khác nhau nên UI loạn ngay.
 */
const svgrOptions = { icon: true };

const nextConfig: NextConfig = {
  /*
   * DEV-ONLY proxy: `npm run dev` (8103) đứng riêng, không có Traefik route
   * /api/v1 → FastAPI như stack compose. Không proxy thì httpApi (base
   * "/api/v1") gọi vào chính FE dev → 404, UI báo "không tải được dữ liệu".
   * Backend chạy trong Docker, reach từ container dev qua gateway 172.17.0.1
   * (xem http.ts). CHỈ áp ở development — production (`next start` trong
   * compose) KHÔNG proxy, để Traefik/compose lo. Đổi đích qua DEV_API_PROXY.
   * [tú→nam] — chỉnh dev-config để xem data thật trên localhost.
   */
  async rewrites() {
    if (process.env.NODE_ENV !== "development") return [];
    const target = process.env.DEV_API_PROXY ?? "http://172.17.0.1:8100/api/v1";
    return [{ source: "/api/v1/:path*", destination: `${target}/:path*` }];
  },
  turbopack: {
    /* Ghim root vào chính thư mục dự án. Không có dòng này, Turbopack dò ngược
       lên và bắt phải package-lock.json lạc ở ~/workspace rồi lấy đó làm gốc —
       sai root thì resolve module và watch file đều lệch. */
    root: path.resolve(__dirname),
    rules: {
      "*.svg": {
        loaders: [
          {
            loader: "@svgr/webpack",
            /* PHẢI truyền options ở đây nữa, không chỉ ở webpack().
               Next 16 dev chạy Turbopack, nên thiếu chỗ này thì `icon: true`
               không có tác dụng lúc dev: icon giữ nguyên width/height gốc —
               mà bộ icon này có tới 10 kích thước khác nhau (8px → 25px),
               nên nút thì icon tí xíu, chỗ khác lại to đùng. */
            options: svgrOptions,
          },
        ],
        as: "*.js",
      },
    },
  },
  webpack(config) {
    config.module.rules.push({
      test: /\.svg$/i,
      issuer: /\.[jt]sx?$/,
      use: [{ loader: "@svgr/webpack", options: svgrOptions }],
    });
    return config;
  },
};

export default nextConfig;
