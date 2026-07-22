/**
 * Nguồn sự thật DUY NHẤT cho mọi panel bung xuống: Dropdown, Select,
 * MultiSelect.
 *
 * Trước đây mỗi cái tự vẽ một kiểu — Dropdown thì rounded-xl p-2, MultiSelect
 * thì rounded-lg + kẻ ngang giữa các dòng, còn Select thì dùng <select> gốc
 * nên popup do hệ điều hành vẽ. Ba thứ bung ra từ ba ô nhập cạnh nhau mà trông
 * khác hẳn nhau.
 *
 * Thêm loại panel mới → dùng lại mấy hằng này, đừng chép class ra chỗ khác.
 */

/** Khung panel. Chỗ gọi tự thêm vị trí (left-0 / right-0) và bề rộng. */
export const DROPDOWN_PANEL =
  "absolute z-40 mt-2 rounded-xl border border-gray-200 bg-white p-2 shadow-theme-lg dark:border-gray-800 dark:bg-gray-dark";

/** Vùng cuộn bên trong panel. max-h chặn list dài tràn khỏi màn hình. */
export const DROPDOWN_SCROLL = "max-h-60 overflow-y-auto custom-scrollbar";

/** Một dòng trong panel. */
export const DROPDOWN_ITEM =
  "flex w-full cursor-pointer items-center gap-3 rounded-lg px-3 py-2 text-left text-theme-sm text-gray-700 transition-colors hover:bg-gray-100 hover:text-gray-800 dark:text-gray-400 dark:hover:bg-white/[0.05] dark:hover:text-gray-200";

/** Dòng đang được bàn phím trỏ tới (aria-activedescendant). */
export const DROPDOWN_ITEM_ACTIVE =
  "bg-gray-100 text-gray-800 dark:bg-white/[0.05] dark:text-gray-200";

/** Dòng đã chọn. */
export const DROPDOWN_ITEM_SELECTED =
  "bg-brand-50 font-medium text-brand-600 dark:bg-brand-500/15 dark:text-brand-300";

/** Ô nhập đóng vai nút mở — cao 44px để thẳng hàng với Input và Button md. */
export const DROPDOWN_TRIGGER =
  "flex h-11 w-full items-center justify-between gap-2 rounded-lg border border-gray-300 bg-transparent px-4 text-sm shadow-theme-xs outline-hidden transition focus-visible:border-brand-300 focus-visible:shadow-focus-ring dark:border-gray-700 dark:bg-gray-900";
