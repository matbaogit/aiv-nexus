"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";

export interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  /** Tiêu đề — screen reader đọc cái này khi hộp thoại mở. Bắt buộc. */
  title: string;
  description?: string;
  children?: React.ReactNode;
  /** Hàng nút ở chân. */
  footer?: React.ReactNode;
  className?: string;
  showCloseButton?: boolean;
  /**
   * Hộp thoại buộc phải quyết: Escape và bấm nền KHÔNG đóng.
   * Chỉ dùng cho hành động phá huỷ — đừng dùng cho hộp thoại thường,
   * người dùng phải luôn thoát ra được.
   */
  forceChoice?: boolean;
}

/** Thứ Tab đi tới được — dùng để nhốt focus trong hộp thoại. */
const FOCUSABLE =
  'a[href],button:not([disabled]),textarea:not([disabled]),input:not([disabled]),select:not([disabled]),[tabindex]:not([tabindex="-1"])';

/**
 * Hộp thoại.
 *
 * Bản trước KHÔNG có gì trong số này — thiếu chúng thì modal chỉ là một cái
 * div nổi lên trông GIỐNG modal:
 *  · `role="dialog"` + `aria-modal` → screen reader mới biết đây là hộp thoại;
 *  · **nhốt focus** → không có thì Tab chạy thẳng ra trang phía sau, người
 *    dùng bàn phím lạc mất mà không biết mình đang ở đâu;
 *  · **đưa focus vào** lúc mở và **trả focus về nút cũ** lúc đóng.
 */
export const Modal: React.FC<ModalProps> = ({
  isOpen,
  onClose,
  title,
  description,
  children,
  footer,
  className = "",
  showCloseButton = true,
  forceChoice = false,
}) => {
  const [mounted, setMounted] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);
  /* Nhớ nút đã mở hộp thoại để trả focus về đúng chỗ khi đóng — không có thì
     focus rơi về <body>, người dùng bàn phím phải Tab lại từ đầu trang. */
  const openerRef = useRef<HTMLElement | null>(null);
  const uid = useId();

  useEffect(() => {
    setMounted(true);
  }, []);

  const close = useCallback(() => {
    if (!forceChoice) onClose();
  }, [forceChoice, onClose]);

  useEffect(() => {
    if (!isOpen) return;

    openerRef.current = document.activeElement as HTMLElement | null;

    const first = panelRef.current?.querySelector<HTMLElement>(FOCUSABLE);
    (first ?? panelRef.current)?.focus();

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        close();
        return;
      }
      if (e.key !== "Tab") return;

      const items = panelRef.current?.querySelectorAll<HTMLElement>(FOCUSABLE);
      if (!items || items.length === 0) {
        // Không có gì để Tab tới → giữ focus ở panel, đừng thả ra ngoài.
        e.preventDefault();
        return;
      }
      const list = Array.from(items);
      const firstEl = list[0];
      const lastEl = list[list.length - 1];

      // Tab ở cuối → vòng về đầu; Shift+Tab ở đầu → vòng về cuối.
      if (!e.shiftKey && document.activeElement === lastEl) {
        e.preventDefault();
        firstEl.focus();
      } else if (e.shiftKey && document.activeElement === firstEl) {
        e.preventDefault();
        lastEl.focus();
      }
    };

    document.addEventListener("keydown", onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
      openerRef.current?.focus();
    };
  }, [isOpen, close]);

  if (!isOpen || !mounted) return null;

  return createPortal(
    <div className="fixed inset-0 z-99999 flex items-center justify-center overflow-y-auto p-4">
      <div
        className="fixed inset-0 bg-gray-900/40 backdrop-blur-[2px]"
        onClick={close}
        aria-hidden="true"
      />

      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={`${uid}-title`}
        aria-describedby={description ? `${uid}-desc` : undefined}
        tabIndex={-1}
        className={`relative w-full max-w-lg rounded-2xl bg-white shadow-theme-xl outline-hidden dark:bg-gray-dark ${className}`}
      >
        <div className="px-6 pt-6">
          <h2
            id={`${uid}-title`}
            className="pr-8 text-lg font-semibold text-gray-800 dark:text-white/90"
          >
            {title}
          </h2>
          {description && (
            <p
              id={`${uid}-desc`}
              className="mt-1.5 text-theme-sm text-gray-500 dark:text-gray-400"
            >
              {description}
            </p>
          )}
        </div>

        {children && <div className="px-6 py-4">{children}</div>}

        {footer && (
          <div className="flex flex-wrap items-center justify-end gap-3 border-t border-gray-100 px-6 py-4 dark:border-gray-800">
            {footer}
          </div>
        )}

        {showCloseButton && !forceChoice && (
          <button
            type="button"
            onClick={close}
            aria-label="Đóng hộp thoại"
            className="absolute right-4 top-4 flex h-8 w-8 items-center justify-center rounded-lg text-gray-400 outline-hidden transition-colors hover:bg-gray-100 hover:text-gray-600 focus-visible:shadow-focus-ring dark:hover:bg-white/10"
          >
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
              <path
                d="M4 4l8 8M12 4l-8 8"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
              />
            </svg>
          </button>
        )}
      </div>
    </div>,
    document.body
  );
};

export default Modal;
