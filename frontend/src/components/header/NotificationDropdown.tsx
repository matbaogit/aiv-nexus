"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Dropdown } from "../ui/dropdown/Dropdown";
import { api } from "@/lib/api";
import type { NotificationItem } from "@/lib/api/types";
import { RISK_LABEL, RISK_TONE } from "@/lib/wording";

/**
 * Thông báo = rủi ro do RULE ENGINE phát hiện, đẩy lên chuông (GET /notifications).
 * KHÔNG phải feed mạng xã hội. Mỗi thông báo trỏ về đúng 1 item ở Pulse.
 *
 * RC tối thiểu (P0.9): fetch-on-open dữ liệu THẬT + render + fail-soft. GET public
 * nên chạy cho cả giám khảo chưa login; KHÔNG gọi POST /read (require_session) —
 * tránh 401 vô nghĩa, "đã đọc" xử lý cục bộ cho tới khi có phiên đăng nhập.
 */

const TONE_CLASS: Record<"error" | "warning" | "light", { border: string; text: string; bg: string }> = {
  error: { border: "border-error-500/30", text: "text-error-500", bg: "bg-error-50 hover:bg-error-100 dark:bg-error-500/10" },
  warning: { border: "border-warning-500/30", text: "text-warning-500", bg: "bg-warning-50 hover:bg-warning-100 dark:bg-warning-500/10" },
  light: { border: "border-gray-300 dark:border-gray-700", text: "text-gray-500 dark:text-gray-400", bg: "bg-gray-50 hover:bg-gray-100 dark:bg-white/5" },
};

function timeAgo(iso: string): string {
  const then = new Date(iso).getTime();
  if (Number.isNaN(then)) return "";
  const diff = Date.now() - then;
  const min = 60_000, hour = 3_600_000, day = 86_400_000;
  if (diff < min) return "vừa xong";
  if (diff < hour) return `${Math.floor(diff / min)} phút trước`;
  if (diff < day) return `${Math.floor(diff / hour)} giờ trước`;
  if (diff < 2 * day) return "hôm qua";
  return `${Math.floor(diff / day)} ngày trước`;
}

export default function NotificationDropdown() {
  const [isOpen, setIsOpen] = useState(false);
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [unread, setUnread] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);
  /** Người dùng đã mở chuông → tắt chấm đỏ cục bộ (không cần POST /read). */
  const [dismissed, setDismissed] = useState(false);
  const mounted = useRef(true);

  const load = useCallback(async () => {
    setLoading(true);
    setError(false);
    try {
      const res = await api.notifications();
      if (!mounted.current) return;
      setItems(res.notifications ?? []);
      setUnread(res.unread_count ?? 0);
    } catch {
      if (mounted.current) setError(true);
    } finally {
      if (mounted.current) setLoading(false);
    }
  }, []);

  // Nạp 1 lần lúc mount để chấm đỏ phản ánh đúng số chưa đọc THẬT.
  useEffect(() => {
    mounted.current = true;
    load();
    return () => {
      mounted.current = false;
    };
  }, [load]);

  const toggle = () => {
    setIsOpen((v) => {
      const next = !v;
      if (next) {
        setDismissed(true); // mở ra coi như đã thấy → tắt chấm đỏ
        load(); // refetch cho tươi
      }
      return next;
    });
  };

  const showDot = unread > 0 && !dismissed;

  return (
    <div className="relative">
      <button
        onClick={toggle}
        aria-label="Thông báo"
        /* dropdown-toggle BẮT BUỘC: Dropdown dùng class này để KHÔNG tính click lên
           chuông là "click ra ngoài". Thiếu nó → click lần 2: mousedown đóng
           (onClose) rồi click lại mở (toggle) → kẹt không đóng được. */
        className="dropdown-toggle relative flex h-11 w-11 items-center justify-center rounded-full border border-gray-200 bg-white text-gray-500 transition-colors hover:bg-gray-100 hover:text-gray-700 dark:border-gray-800 dark:bg-gray-900 dark:text-gray-400 dark:hover:bg-gray-800 dark:hover:text-white"
      >
        {showDot && (
          <span className="absolute right-0 top-0.5 z-10 h-2 w-2 rounded-full bg-error-500">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-error-400 opacity-75" />
          </span>
        )}
        <svg className="fill-current" width="20" height="20" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path
            fillRule="evenodd"
            clipRule="evenodd"
            d="M10.75 2.29248C10.75 1.87827 10.4143 1.54248 10 1.54248C9.58583 1.54248 9.25004 1.87827 9.25004 2.29248V2.83613C6.08266 3.20733 3.62504 5.9004 3.62504 9.16748V14.4591H3.33337C2.91916 14.4591 2.58337 14.7949 2.58337 15.2091C2.58337 15.6234 2.91916 15.9591 3.33337 15.9591H16.6667C17.0809 15.9591 17.4167 15.6234 17.4167 15.2091C17.4167 14.7949 17.0809 14.4591 16.6667 14.4591H16.375V9.16748C16.375 5.9004 13.9174 3.20733 10.75 2.83613V2.29248ZM14.875 14.4591V9.16748C14.875 6.47509 12.6924 4.29248 10 4.29248C7.30765 4.29248 5.12504 6.47509 5.12504 9.16748V14.4591H14.875ZM8.00004 17.7085C8.00004 18.1228 8.33583 18.4585 8.75004 18.4585H11.25C11.6643 18.4585 12 18.1228 12 17.7085C12 17.2943 11.6643 16.9585 11.25 16.9585H8.75004C8.33583 16.9585 8.00004 17.2943 8.00004 17.7085Z"
            fill="currentColor"
          />
        </svg>
      </button>

      <Dropdown
        isOpen={isOpen}
        onClose={() => setIsOpen(false)}
        className="absolute -right-[240px] mt-[17px] flex h-auto max-h-[480px] w-[350px] flex-col rounded-2xl border border-gray-200 bg-white p-3 shadow-theme-lg dark:border-gray-800 dark:bg-gray-dark sm:w-[361px] lg:right-0"
      >
        <div className="mb-3 flex items-center justify-between border-b border-gray-100 pb-3 dark:border-gray-700">
          <h5 className="text-lg font-semibold text-gray-800 dark:text-gray-200">Thông báo</h5>
          {unread > 0 && (
            <span className="rounded-full bg-error-50 px-2 py-0.5 text-xs font-medium text-error-500 dark:bg-error-500/10">
              {unread} chưa đọc
            </span>
          )}
        </div>

        <div className="flex flex-col gap-2 overflow-y-auto">
          {loading && items.length === 0 ? (
            <p className="py-6 text-center text-sm text-gray-500 dark:text-gray-400">Đang tải…</p>
          ) : error ? (
            <p className="py-6 text-center text-sm text-gray-500 dark:text-gray-400">
              Chưa lấy được thông báo. Thử lại sau.
            </p>
          ) : items.length === 0 ? (
            <p className="py-6 text-center text-sm text-gray-500 dark:text-gray-400">
              Chưa có tín hiệu rủi ro mới.
            </p>
          ) : (
            items.map((n) => {
              const tone = TONE_CLASS[RISK_TONE[n.level]];
              return (
                <Link
                  key={n.id}
                  href={`/pulse#pulse-card-${n.link.item_id}`}
                  onClick={() => setIsOpen(false)}
                  className={`flex flex-col gap-1 rounded-lg border p-3 transition-colors ${tone.border} ${tone.bg} ${
                    n.read ? "opacity-70" : ""
                  }`}
                >
                  <span className={`text-xs font-medium uppercase ${tone.text}`}>{RISK_LABEL[n.level]}</span>
                  <span className="text-sm text-gray-800 dark:text-white/90">{n.title}</span>
                  <span className="text-xs text-gray-500 dark:text-gray-400">Rule engine · {timeAgo(n.created_at)}</span>
                </Link>
              );
            })
          )}
        </div>

        <Link
          href="/pulse"
          onClick={() => setIsOpen(false)}
          className="mt-3 block rounded-lg border border-gray-300 p-2 text-center text-sm font-medium text-gray-700 transition-colors hover:bg-gray-100 dark:border-gray-700 dark:text-gray-400 dark:hover:bg-white/5"
        >
          Xem Quản lý công việc
        </Link>
      </Dropdown>
    </div>
  );
}
