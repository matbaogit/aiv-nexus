"use client";

import { useEffect, useState } from "react";

/** Vai trò DEMO (Lead chốt 18/07 đêm): giả lập phân quyền Ở CLIENT cho luồng
    trình diễn — KHÔNG phải bảo mật/RBAC (backend không phân quyền theo vai này).
    - manager: thấy đủ Quản lý công việc + nhóm Dữ liệu.
    - volunteer: CHỈ thấy "Sự kiện & việc của tôi" (/onboarding) — RoleGuard redirect.
    Đổi vai = đổi cả layout ngay (custom event cùng-tab + storage event khác-tab). */

export type ViewRole = "manager" | "volunteer";
const KEY = "aiv-view-role";
const EVT = "aiv-role-change";

export const VOLUNTEER_HOME = "/onboarding";
export const MANAGER_HOME = "/pulse";
/** Route volunteer được phép trong (admin) — ngoài danh sách: RoleGuard đưa về HOME. */
export const VOLUNTEER_ALLOWED = [VOLUNTEER_HOME];

export function getRole(): ViewRole {
  if (typeof window === "undefined") return "manager";
  return localStorage.getItem(KEY) === "volunteer" ? "volunteer" : "manager";
}

export function setRole(r: ViewRole) {
  localStorage.setItem(KEY, r);
  window.dispatchEvent(new CustomEvent(EVT));
}

/** Hook: vai hiện tại, tự re-render khi đổi (cùng tab lẫn tab khác). */
export function useViewRole(): ViewRole {
  const [role, set] = useState<ViewRole>("manager");
  useEffect(() => {
    const sync = () => set(getRole());
    sync();
    window.addEventListener(EVT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(EVT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);
  return role;
}
