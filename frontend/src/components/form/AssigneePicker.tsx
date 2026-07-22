"use client";

import { useEffect, useRef, useState } from "react";
import type { RepoEntity } from "@/lib/api";
import Input from "@/components/form/input/InputField";
import { ChevronDownIcon, PencilIcon } from "@/icons";

/** "Hà Nguyễn" → "HN" cho avatar chữ cái. */
export const initials = (name: string) =>
  name
    .trim()
    .split(/\s+/)
    .map((w) => w[0] ?? "")
    .filter(Boolean)
    .slice(0, 2)
    .join("")
    .toUpperCase();

export function MiniAvatar({ name }: { name: string }) {
  return (
    <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-gradient-to-br from-brand-400 to-brand-600 text-[11px] font-bold text-white">
      {initials(name)}
    </span>
  );
}

/**
 * Ô "Giao cho" theo mockup BA (CR-032/CR-034): dropdown nhân sự có avatar chữ cái.
 * Giá trị KHÔNG nằm trong danh sách (vd "team Design" prefill từ blocker) vẫn hiển thị
 * bình thường; mục cuối "Nhập tên khác…" chuyển sang gõ tay (kho trống → gõ tay luôn).
 */
export default function AssigneePicker({
  value,
  onChange,
  persons,
  placeholder = "Chọn người phụ trách",
}: {
  value: string;
  onChange: (name: string) => void;
  persons: RepoEntity[];
  placeholder?: string;
}) {
  const [open, setOpen] = useState(false);
  const [freeText, setFreeText] = useState(persons.length === 0);
  const wrapRef = useRef<HTMLDivElement>(null);

  /* Kho rỗng (mock trống / lỗi tải) → không có gì để chọn, vào thẳng chế độ gõ tay. */
  useEffect(() => {
    if (persons.length === 0) setFreeText(true);
  }, [persons.length]);

  /* Bấm ra ngoài thì đóng dropdown. */
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (!wrapRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [open]);

  if (freeText) {
    return (
      <div className="relative">
        <Input
          placeholder="Tên người phụ trách"
          value={value}
          onChange={(e) => onChange(e.target.value)}
        />
        {persons.length > 0 && (
          <button
            type="button"
            title="Chọn từ danh sách nhân sự"
            onClick={() => setFreeText(false)}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-brand-500"
          >
            <ChevronDownIcon className="h-4 w-4" />
          </button>
        )}
      </div>
    );
  }

  return (
    <div ref={wrapRef} className="relative">
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className="flex h-11 w-full items-center gap-2.5 rounded-lg border border-gray-300 bg-transparent px-3 text-left text-theme-sm text-gray-800 focus:border-brand-300 focus:outline-none focus:ring-3 focus:ring-brand-500/10 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90"
      >
        {value ? (
          <>
            <MiniAvatar name={value} />
            <span className="truncate">{value}</span>
          </>
        ) : (
          <span className="text-gray-400">{placeholder}</span>
        )}
        <ChevronDownIcon className="ml-auto h-4 w-4 shrink-0 text-gray-400" />
      </button>
      {open && (
        <ul
          role="listbox"
          className="absolute z-20 mt-1.5 max-h-56 w-full overflow-y-auto rounded-xl border border-gray-200 bg-white p-1.5 shadow-theme-lg dark:border-gray-700 dark:bg-gray-900"
        >
          {persons.map((p) => (
            <li key={p.id}>
              <button
                type="button"
                role="option"
                aria-selected={p.name === value}
                onClick={() => {
                  onChange(p.name);
                  setOpen(false);
                }}
                className={`flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-theme-sm transition ${
                  p.name === value
                    ? "bg-brand-50 text-brand-600 dark:bg-brand-500/15 dark:text-brand-300"
                    : "text-gray-700 hover:bg-gray-50 dark:text-gray-300 dark:hover:bg-white/5"
                }`}
              >
                <MiniAvatar name={p.name} />
                <span className="min-w-0">
                  <span className="block truncate font-medium">{p.name}</span>
                  {p.team && (
                    <span className="block truncate text-theme-xs text-gray-400">{p.team}</span>
                  )}
                </span>
              </button>
            </li>
          ))}
          <li className="mt-1 border-t border-gray-100 pt-1 dark:border-gray-800">
            <button
              type="button"
              onClick={() => {
                setFreeText(true);
                setOpen(false);
              }}
              className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-theme-xs text-gray-500 hover:bg-gray-50 dark:text-gray-400 dark:hover:bg-white/5"
            >
              <PencilIcon className="h-3.5 w-3.5" /> Nhập tên khác…
            </button>
          </li>
        </ul>
      )}
    </div>
  );
}
