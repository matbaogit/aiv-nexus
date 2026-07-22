"use client";

import Link from "next/link";
import { useState } from "react";
import { ThemeToggleButton } from "@/components/common/ThemeToggleButton";
import Badge from "@/components/ui/badge/Badge";
import { DsSidebarMobile } from "./DsSidebar";

/**
 * Top bar của thư viện. Cố ý KHÔNG dùng AppHeader của sản phẩm — cái đó có ô
 * tìm kiếm, chuông thông báo, avatar người dùng: toàn thứ vô nghĩa với một
 * trang tài liệu, và có thì người xem lại tưởng đang ở trong sản phẩm.
 */
export default function DsTopBar() {
  const [navOpen, setNavOpen] = useState(false);

  return (
    <header className="sticky top-0 z-99 border-b border-gray-200 bg-white/90 backdrop-blur-md dark:border-gray-800 dark:bg-gray-900/90">
      <div className="flex h-16 items-center gap-4 px-4 md:px-6">
        {/* Mở nav trên mobile — dưới lg thì sidebar bị ẩn, không có nút này
            thì cả thư viện không điều hướng được bằng điện thoại. */}
        <button
          type="button"
          onClick={() => setNavOpen((v) => !v)}
          aria-expanded={navOpen}
          aria-label="Danh mục"
          className="flex h-9 w-9 items-center justify-center rounded-lg border border-gray-200 text-gray-500 outline-hidden focus-visible:shadow-focus-ring dark:border-gray-800 lg:hidden"
        >
          <svg width="16" height="12" viewBox="0 0 16 12" fill="none">
            <path
              d="M1 1h14M1 6h14M1 11h14"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
            />
          </svg>
        </button>

        {/* Logo đã nằm trong sidebar (giống sản phẩm) — top bar chỉ giữ tên
            trang, không lặp lại logo lần hai. */}
        <span className="text-theme-sm font-semibold text-gray-800 dark:text-white/90">
          Design System
        </span>

        <Badge color="light" size="sm">
          v0.1
        </Badge>

        <div className="ml-auto flex items-center gap-2">
          <ThemeToggleButton />
          <Link
            href="/"
            className="rounded-lg border border-gray-200 px-3 py-2 text-theme-sm text-gray-600 outline-hidden transition-colors hover:border-brand-500 hover:text-brand-500 focus-visible:shadow-focus-ring dark:border-gray-800 dark:text-gray-400"
          >
            Về sản phẩm
          </Link>
        </div>
      </div>

      {navOpen && (
        <div className="border-t border-gray-200 px-4 py-4 dark:border-gray-800 lg:hidden">
          <DsSidebarMobile onNavigate={() => setNavOpen(false)} />
        </div>
      )}
    </header>
  );
}
