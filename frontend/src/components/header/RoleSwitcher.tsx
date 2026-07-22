"use client";

import { useRouter } from "next/navigation";
import {
  MANAGER_HOME,
  setRole,
  useViewRole,
  VOLUNTEER_HOME,
  type ViewRole,
} from "@/lib/role";

/** Chuyển vai DEMO (segmented) — đổi vai là ĐỔI CẢ LAYOUT: nav thay đổi
    (AppSidebar đọc cùng hook) + điều hướng về trang chính của vai. Giả lập
    phân quyền phục vụ trình diễn, không phải bảo mật (lib/role.ts). */
export default function RoleSwitcher() {
  const role = useViewRole();
  const router = useRouter();

  const change = (r: ViewRole) => {
    if (r === role) return;
    setRole(r);
    router.push(r === "volunteer" ? VOLUNTEER_HOME : MANAGER_HOME);
  };

  const seg = (r: ViewRole, label: string) => (
    <button
      type="button"
      onClick={() => change(r)}
      aria-pressed={role === r}
      className={`rounded-lg px-3 py-1.5 text-theme-xs font-semibold transition-colors ${
        role === r
          ? "bg-brand-500 text-white shadow-theme-xs"
          : "text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
      }`}
    >
      {label}
    </button>
  );

  return (
    <div
      className="hidden items-center gap-0.5 rounded-xl border border-gray-200 bg-gray-50 p-0.5 dark:border-gray-800 dark:bg-white/[0.03] sm:flex"
      role="group"
      aria-label="Chuyển vai trò demo"
    >
      {seg("manager", "Quản lý")}
      {seg("volunteer", "Nhân viên")}
    </div>
  );
}
