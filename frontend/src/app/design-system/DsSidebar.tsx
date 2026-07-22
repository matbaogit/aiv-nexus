"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { FC, SVGProps } from "react";
import * as Icons from "@/icons";
import { HorizontaLDots } from "@/icons";
import { DS_NAV } from "./nav";

const ICONS = Icons as unknown as Record<string, FC<SVGProps<SVGSVGElement>>>;

/** Một danh sách nhóm + mục. Dùng chung cho cả bản desktop lẫn mobile. */
function NavList({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();

  return (
    <div className="flex flex-col gap-4">
      {DS_NAV.map((section) => (
        <div key={section.title}>
          <h2 className="mb-4 flex text-xs uppercase leading-[20px] text-gray-500">
            {section.title}
          </h2>
          <ul className="flex flex-col gap-4">
            {section.items.map((item) => {
              const active = pathname === item.path;
              const Icon = ICONS[item.icon] ?? HorizontaLDots;

              if (item.planned) {
                return (
                  <li key={item.path}>
                    <span
                      className="menu-item menu-item-inactive cursor-not-allowed opacity-50"
                      title="Chưa dựng"
                    >
                      <span className="menu-item-icon-size menu-item-icon-inactive">
                        <Icon />
                      </span>
                      <span className="menu-item-text">{item.name}</span>
                      <span className="ml-auto text-[10px] uppercase text-gray-400">
                        sắp có
                      </span>
                    </span>
                  </li>
                );
              }

              return (
                <li key={item.path}>
                  <Link
                    href={item.path}
                    onClick={onNavigate}
                    aria-current={active ? "page" : undefined}
                    className={`menu-item group ${
                      active ? "menu-item-active" : "menu-item-inactive"
                    }`}
                  >
                    <span
                      className={`menu-item-icon-size ${
                        active
                          ? "menu-item-icon-active"
                          : "menu-item-icon-inactive"
                      }`}
                    >
                      <Icon />
                    </span>
                    <span className="menu-item-text">{item.name}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </div>
  );
}

/**
 * Sidebar của thư viện — dựng theo ĐÚNG khung sidebar sản phẩm: cố định trái,
 * cao hết màn hình, logo trên đầu, nhóm có tiêu đề, mục có icon + nhãn, và
 * cùng nền `bg-gradient-sidebar`.
 *
 * Dùng lại các utility `menu-item*` trong globals.css — chính thứ AppSidebar
 * dùng. Chép class ra đây là hai thanh menu trôi khỏi nhau ngay lần sửa đầu.
 */
export default function DsSidebar() {
  return (
    <aside className="bg-gradient-sidebar fixed left-0 top-0 z-50 hidden h-screen w-[290px] flex-col border-r border-gray-200 px-5 text-gray-900 dark:border-gray-800 dark:bg-gray-900 dark:bg-none lg:flex">
      <div className="flex py-8">
        <Link href="/design-system" className="flex items-center gap-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            className="h-8 w-auto dark:hidden"
            src="/logo.svg"
            alt="AIV Nexus"
          />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            className="hidden h-8 w-auto dark:block"
            src="/logo-dark.svg"
            alt="AIV Nexus"
          />
        </Link>
      </div>

      <nav
        aria-label="Danh mục AIV Design System"
        className="no-scrollbar flex flex-col overflow-y-auto pb-8"
      >
        <NavList />
      </nav>
    </aside>
  );
}

/** Bản mobile — cùng dữ liệu, đặt trong panel xổ của top bar. */
export function DsSidebarMobile({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <nav aria-label="Danh mục AIV Design System">
      <NavList onNavigate={onNavigate} />
    </nav>
  );
}
