"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import {
  ChatIcon,
  ChevronDownIcon,
  DatabaseIcon,
  GridIcon,
  HorizontaLDots,
  ListIcon,
  PieChartIcon,
  PaperPlaneIcon,
  SearchIcon,
} from "../icons";
import { useSidebar } from "../context/SidebarContext";
import { useViewRole } from "@/lib/role";

type NavItem = {
  name: string;
  icon: React.ReactNode;
  path?: string;
  subItems?: { name: string; path: string; pro?: boolean; new?: boolean }[];
};

/* Nav sản phẩm (đổi tên tiếng người theo yêu cầu UX):
   Dashboard (placeholder — chưa có, làm sau) · Nạp thông tin (=inbox) · Quản lý
   công việc (=pulse) · Tra cứu (=memory) · Kho dữ liệu (=repository). Route giữ
   nguyên để không vỡ link nội bộ; chỉ NHÃN đổi. */
/* IA theo VAI DEMO (Lead chốt 18/07 đêm — lib/role.ts):
   - Quản lý: Tổng quan (/dashboard — ĐÃ dựng: DashboardView + page.tsx) ·
     Quản lý công việc (/pulse) · Nạp thông tin (/) · Kho dữ liệu (/repository) ·
     Tra cứu (/memory).
   - Volunteer: DUY NHẤT "Sự kiện & việc của tôi" (/onboarding). */
const managerNav: NavItem[] = [
  { icon: <GridIcon />, name: "Tổng quan", path: "/dashboard" },
  { icon: <PieChartIcon />, name: "Quản lý công việc", path: "/pulse" },
  { icon: <PaperPlaneIcon />, name: "Nạp thông tin", path: "/" },
  { icon: <DatabaseIcon />, name: "Kho dữ liệu", path: "/repository" },
  { icon: <SearchIcon />, name: "Tra cứu", path: "/memory" },
];
const volunteerNav: NavItem[] = [
  { icon: <ListIcon />, name: "Sự kiện & việc của tôi", path: "/onboarding" },
];

/**
 * Rỗng — CỐ Ý. AIV Design System là site riêng (`/design-system`, vỏ riêng),
 * không phải mục sản phẩm. Đường vào: footer trang Inbox.
 */
const othersItems: NavItem[] = [];

const AppSidebar: React.FC = () => {
  const viewRole = useViewRole();
  const navItems = viewRole === "volunteer" ? volunteerNav : managerNav;
  const { isExpanded, isMobileOpen, isHovered, setIsHovered } = useSidebar();
  const pathname = usePathname();

  const [openSubmenu, setOpenSubmenu] = useState<{
    type: "main" | "others";
    index: number;
  } | null>(null);
  const [subMenuHeight, setSubMenuHeight] = useState<Record<string, number>>(
    {},
  );
  const subMenuRefs = useRef<Record<string, HTMLDivElement | null>>({});

  // const isActive = (path: string) => pathname === path;
  const isActive = useCallback((path: string) => pathname === path, [pathname]);

  useEffect(() => {
    let submenuMatched = false;
    ["main", "others"].forEach((menuType) => {
      const items = menuType === "main" ? navItems : othersItems;
      items.forEach((nav, index) => {
        if (nav.subItems) {
          nav.subItems.forEach((subItem) => {
            if (isActive(subItem.path)) {
              setOpenSubmenu({
                type: menuType as "main" | "others",
                index,
              });
              submenuMatched = true;
            }
          });
        }
      });
    });

    if (!submenuMatched) {
      setOpenSubmenu(null);
    }
  }, [pathname, isActive]);

  useEffect(() => {
    if (openSubmenu !== null) {
      const key = `${openSubmenu.type}-${openSubmenu.index}`;
      if (subMenuRefs.current[key]) {
        setSubMenuHeight((prevHeights) => ({
          ...prevHeights,
          [key]: subMenuRefs.current[key]?.scrollHeight || 0,
        }));
      }
    }
  }, [openSubmenu]);

  const handleSubmenuToggle = (index: number, menuType: "main" | "others") => {
    setOpenSubmenu((prevOpenSubmenu) => {
      if (
        prevOpenSubmenu &&
        prevOpenSubmenu.type === menuType &&
        prevOpenSubmenu.index === index
      ) {
        return null;
      }
      return { type: menuType, index };
    });
  };

  const renderMenuItems = (items: NavItem[], menuType: "main" | "others") => (
    <ul className="flex flex-col gap-4">
      {items.map((nav, index) => (
        <li key={nav.name}>
          {nav.subItems ? (
            <button
              onClick={() => handleSubmenuToggle(index, menuType)}
              className={`menu-item group ${
                openSubmenu?.type === menuType && openSubmenu?.index === index
                  ? "menu-item-active"
                  : "menu-item-inactive"
              } cursor-pointer ${
                !isExpanded && !isHovered
                  ? "lg:justify-center"
                  : "lg:justify-start"
              }`}
            >
              <span
                className={`menu-item-icon-size  ${
                  openSubmenu?.type === menuType && openSubmenu?.index === index
                    ? "menu-item-icon-active"
                    : "menu-item-icon-inactive"
                }`}
              >
                {nav.icon}
              </span>
              {(isExpanded || isHovered || isMobileOpen) && (
                <span className="menu-item-text">{nav.name}</span>
              )}
              {(isExpanded || isHovered || isMobileOpen) && (
                <ChevronDownIcon
                  className={`ml-auto w-5 h-5 transition-transform duration-200 ${
                    openSubmenu?.type === menuType &&
                    openSubmenu?.index === index
                      ? "rotate-180 text-brand-500"
                      : ""
                  }`}
                />
              )}
            </button>
          ) : (
            nav.path && (
              <Link
                href={nav.path}
                className={`menu-item group ${
                  isActive(nav.path) ? "menu-item-active" : "menu-item-inactive"
                }`}
              >
                <span
                  className={`menu-item-icon-size ${
                    isActive(nav.path)
                      ? "menu-item-icon-active"
                      : "menu-item-icon-inactive"
                  }`}
                >
                  {nav.icon}
                </span>
                {(isExpanded || isHovered || isMobileOpen) && (
                  <span className="menu-item-text">{nav.name}</span>
                )}
              </Link>
            )
          )}
          {nav.subItems && (isExpanded || isHovered || isMobileOpen) && (
            <div
              ref={(el) => {
                subMenuRefs.current[`${menuType}-${index}`] = el;
              }}
              className="overflow-hidden transition-all duration-300"
              style={{
                height:
                  openSubmenu?.type === menuType && openSubmenu?.index === index
                    ? `${subMenuHeight[`${menuType}-${index}`]}px`
                    : "0px",
              }}
            >
              <ul className="mt-2 space-y-1 ml-9">
                {nav.subItems.map((subItem) => (
                  <li key={subItem.name}>
                    <Link
                      href={subItem.path}
                      className={`menu-dropdown-item ${
                        isActive(subItem.path)
                          ? "menu-dropdown-item-active"
                          : "menu-dropdown-item-inactive"
                      }`}
                    >
                      {subItem.name}
                      <span className="flex items-center gap-1 ml-auto">
                        {subItem.new && (
                          <span
                            className={`ml-auto ${
                              isActive(subItem.path)
                                ? "menu-dropdown-badge-active"
                                : "menu-dropdown-badge-inactive"
                            } menu-dropdown-badge`}
                          >
                            new
                          </span>
                        )}
                        {subItem.pro && (
                          <span
                            className={`ml-auto ${
                              isActive(subItem.path)
                                ? "menu-dropdown-badge-active"
                                : "menu-dropdown-badge-inactive"
                            } menu-dropdown-badge`}
                          >
                            pro
                          </span>
                        )}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </li>
      ))}
    </ul>
  );

  return (
    <aside
      /* Nền dùng token bg-gradient-sidebar, KHÔNG style inline. Sidebar design
         system dùng đúng class này → hai thanh menu không thể lệch nhau, và
         đổi màu chỉ sửa globals.css. */
      className={`bg-gradient-sidebar fixed mt-16 flex flex-col lg:mt-0 top-0 px-5 left-0 dark:border-gray-800 text-gray-900 h-screen transition-all duration-300 ease-in-out z-50 border-r border-gray-200
        ${
          isExpanded || isMobileOpen
            ? "w-[250px]"
            : isHovered
              ? "w-[250px]"
              : "w-[90px]"
        }
        ${isMobileOpen ? "translate-x-0" : "-translate-x-full"}
        lg:translate-x-0`}
      onMouseEnter={() => !isExpanded && setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      <div
        className={`py-8 flex ${
          !isExpanded && !isHovered ? "lg:justify-center" : "justify-start"
        }`}
      >
        <Link href="/">
          {/* Chữ "Nexus" trong logo là fill đen → chìm vào nền dark. Nên có 2
              bản: logo-dark.svg đổi chữ sang trắng. Icon không cần vì không có
              fill đen. */}
          {/* Dùng <img> chứ không phải next/image: logo là SVG vector — next/image
              không tối ưu SVG, mà lại bắt khai width/height khớp tỉ lệ gốc
              (369×85 = 4.34, không ra số nguyên) nên luôn cảnh báo lệch tỉ lệ.
              Với vector, để CSS quyết kích thước vừa đúng vừa gọn hơn. */}
          {isExpanded || isHovered || isMobileOpen ? (
            <>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                className="h-10 w-auto dark:hidden"
                src="/logo.svg"
                alt="AIV Nexus"
              />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                className="hidden h-10 w-auto dark:block"
                src="/logo-dark.svg"
                alt="AIV Nexus"
              />
            </>
          ) : (
            // eslint-disable-next-line @next/next/no-img-element
            <img className="h-8 w-8" src="/logo-icon.svg" alt="AIV Nexus" />
          )}
        </Link>
      </div>
      <div className="flex flex-col overflow-y-auto duration-300 ease-linear no-scrollbar">
        <nav className="mb-6">
          <div className="flex flex-col gap-4">
            <div>
              <h2
                className={`mb-4 text-xs uppercase flex leading-[20px] text-gray-400 ${
                  !isExpanded && !isHovered
                    ? "lg:justify-center"
                    : "justify-start"
                }`}
              >
                {isExpanded || isHovered || isMobileOpen ? (
                  "Quy trình"
                ) : (
                  <HorizontaLDots className="size-6" />
                )}
              </h2>
              {renderMenuItems(navItems, "main")}
            </div>
            {/* Nhóm rỗng thì ẩn cả tiêu đề — không thì sidebar có một mục
                "Nội bộ" trống trơn, trông như đang lỗi. */}
            {othersItems.length > 0 && (
              <div>
                <h2
                  className={`mb-4 flex text-xs uppercase leading-[20px] text-gray-500 ${
                    !isExpanded && !isHovered
                      ? "lg:justify-center"
                      : "justify-start"
                  }`}
                >
                  {isExpanded || isHovered || isMobileOpen ? (
                    "Nội bộ"
                  ) : (
                    <HorizontaLDots />
                  )}
                </h2>
                {renderMenuItems(othersItems, "others")}
              </div>
            )}
          </div>
        </nav>
      </div>
    </aside>
  );
};

export default AppSidebar;
