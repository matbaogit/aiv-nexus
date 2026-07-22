/**
 * Nav của AIV Design System.
 *
 * Chỉ liệt kê thứ **thật sự có trong code**. Liệt kê ra mà bấm vào trống là
 * tài liệu nói dối, và người trong đội sẽ mất niềm tin vào cả trang này.
 * Có code nhưng chưa có tài liệu → planned: true, hiện mờ kèm "sắp có".
 *
 * Cấu trúc bám đúng sidebar sản phẩm: nhóm có tiêu đề, mục có icon + nhãn.
 * Thêm component mới → thêm 1 dòng ở đây.
 */

export type NavItem = {
  name: string;
  path: string;
  /** Tên icon trong `@/icons` — sidebar tra ngược ra component. */
  icon: string;
  /** Chưa dựng — hiện mờ, không cho bấm. Trung thực hơn là giấu đi. */
  planned?: boolean;
};

export type NavSection = {
  title: string;
  items: NavItem[];
};

/* Ba tầng, đi từ trừu tượng xuống cụ thể — cũng là thứ tự nên đọc:
   Bắt đầu → Foundation (token) → Components (thứ dựng từ token). */
export const DS_NAV: NavSection[] = [
  {
    title: "Bắt đầu",
    items: [{ name: "Tổng quan", path: "/design-system", icon: "GridIcon" }],
  },
  {
    title: "Foundation",
    items: [
      { name: "Màu sắc", path: "/design-system/colors", icon: "PieChartIcon" },
      { name: "Typography", path: "/design-system/typography", icon: "DocsIcon" },
      {
        name: "Spacing & Radius",
        path: "/design-system/spacing",
        icon: "BoxCubeIcon",
      },
      { name: "Icons", path: "/design-system/icons", icon: "ShootingStarIcon" },
    ],
  },
  {
    /* "Components" chứ không phải "Elements": tên cũ nghe như thẻ HTML thô,
       trong khi đây là component React có hành vi. Tiêu đề Foundation/Elements
       BÊN TRONG mỗi trang thì giữ nguyên — đó là hai phần của một trang. */
    title: "Components",
    items: [
      { name: "Buttons", path: "/design-system/buttons", icon: "BoltIcon" },
      {
        name: "Buttons Group",
        path: "/design-system/buttons-group",
        icon: "GroupIcon",
      },
      {
        name: "Dropdowns",
        path: "/design-system/dropdowns",
        icon: "ChevronDownIcon",
      },
      { name: "Badges", path: "/design-system/badges", icon: "CheckCircleIcon" },
      { name: "Alerts", path: "/design-system/alerts", icon: "AlertIcon" },
      { name: "Cards", path: "/design-system/cards", icon: "BoxIcon" },
      { name: "Tables", path: "/design-system/tables", icon: "TableIcon" },
      { name: "Modals", path: "/design-system/modals", icon: "PageIcon" },
      {
        name: "Avatars",
        path: "/design-system/avatars",
        icon: "UserCircleIcon",
        planned: true,
      },
    ],
  },
  {
    /* Form tách nhóm riêng: nó đủ lớn (12 component) và người tìm form thường
       tìm cả cụm, không tìm lẻ từng ô. */
    title: "Forms",
    items: [
      { name: "Form Elements", path: "/design-system/forms", icon: "ListIcon" },
      {
        name: "Form Layout",
        path: "/design-system/form-layout",
        icon: "PlugInIcon",
      },
    ],
  },
];
