/**
 * SEAM API — chỗ DUY NHẤT nối FE với backend.
 *
 * Hôm nay trỏ vào mock (khớp `backend/app/schemas.py`). Backend đã có code
 * nhưng chưa chạy local. Khi `docker compose up` (backend ở :8100), đổi ĐÚNG
 * FILE NÀY sang HTTP client thật:
 *
 *   const base = process.env.NEXT_PUBLIC_API_BASE ?? "http://localhost:8100/api/v1";
 *   export const api = { extract: (c) => fetch(`${base}/extract`, …), … };
 *   export const IS_MOCK = false;
 *
 * Không component nào import mock trực tiếp — gỡ mock (phiếu 06_FE_TU) là sửa
 * đúng 1 chỗ, không phải lùng khắp src/.
 */

import { httpApi } from "./http";

/** true = đang chạy dữ liệu giả. Surface dùng cờ này để hiện badge cảnh báo. */
export const IS_MOCK = false;

/** P0.9: seam = API THẬT. Quay lại mock khi cần dev offline:
 *  import { mockApi } from "./mock"; export const api = mockApi; IS_MOCK = true */
export const api = httpApi;

export { ApiError } from "./http";
export * from "./types";
