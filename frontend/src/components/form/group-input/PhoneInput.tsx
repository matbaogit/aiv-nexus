"use client";

import { useEffect, useId, useRef, useState } from "react";
import { ChevronDownIcon } from "@/icons";
import {
  DROPDOWN_PANEL,
  DROPDOWN_SCROLL,
  DROPDOWN_ITEM,
  DROPDOWN_ITEM_ACTIVE,
  DROPDOWN_ITEM_SELECTED,
} from "@/components/ui/dropdown/panel";

interface CountryCode {
  code: string;
  label: string;
}

interface PhoneInputProps {
  countries: CountryCode[];
  placeholder?: string;
  onChange?: (phoneNumber: string) => void;
  selectPosition?: "start" | "end";
  defaultCountry?: string;
}

/**
 * Ô điện thoại có mã vùng.
 *
 * ⚠ Bản trước dùng `<select>` gốc cho phần chọn nước, nên phần bung xuống do
 * HỆ ĐIỀU HÀNH vẽ (nền xanh, font hệ thống) — đứng cạnh Select và MultiSelect
 * đã đồng bộ thì nó lạc hẳn ra. Giờ dùng CHUNG panel với Dropdown/Select/
 * MultiSelect, và tự lo bàn phím: ↑ ↓ Enter Esc.
 */
export default function PhoneInput({
  countries,
  placeholder = "912 345 678",
  onChange,
  selectPosition = "start",
  defaultCountry,
}: PhoneInputProps) {
  const [country, setCountry] = useState(
    defaultCountry ?? countries[0]?.code ?? "",
  );
  const dial = (c: string) => countries.find((x) => x.code === c)?.label ?? "";
  const [phone, setPhone] = useState(dial(country));
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const rootRef = useRef<HTMLDivElement>(null);
  const uid = useId();

  useEffect(() => {
    if (!open) return;
    const onDoc = (e: MouseEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, [open]);

  const pick = (code: string) => {
    setCountry(code);
    /* Đổi nước thì thay luôn mã vùng — người dùng vừa nói họ ở nước khác,
       giữ mã cũ là chắc chắn sai. */
    const next = dial(code);
    setPhone(next);
    onChange?.(next);
    setOpen(false);
  };

  const onKey = (e: React.KeyboardEvent) => {
    if (!open && ["ArrowDown", "ArrowUp", "Enter", " "].includes(e.key)) {
      e.preventDefault();
      setOpen(true);
      setActive(countries.findIndex((c) => c.code === country));
      return;
    }
    if (!open) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((i) => (i + 1) % countries.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((i) => (i - 1 + countries.length) % countries.length);
    } else if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      if (countries[active]) pick(countries[active].code);
    } else if (e.key === "Escape") {
      e.preventDefault();
      setOpen(false);
    } else if (e.key === "Tab") {
      setOpen(false);
    }
  };

  const picker = (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={`${uid}-list`}
        aria-label="Mã vùng quốc gia"
        onClick={() => {
          setOpen((v) => !v);
          setActive(countries.findIndex((c) => c.code === country));
        }}
        onKeyDown={onKey}
        className={`flex h-11 items-center gap-1.5 bg-transparent px-3.5 text-sm text-gray-700 outline-hidden focus-visible:shadow-focus-ring dark:text-gray-400 ${
          selectPosition === "start"
            ? "rounded-l-lg border-r border-gray-200 dark:border-gray-800"
            : "rounded-r-lg border-l border-gray-200 dark:border-gray-800"
        }`}
      >
        {country}
        <ChevronDownIcon
          className={`text-gray-500 transition-transform duration-200 ${
            open ? "rotate-180" : ""
          }`}
        />
      </button>

      {open && (
        <ul
          id={`${uid}-list`}
          role="listbox"
          className={`${DROPDOWN_PANEL} ${DROPDOWN_SCROLL} left-0 w-40`}
        >
          {countries.map((c, i) => {
            const sel = c.code === country;
            return (
              <li
                key={c.code}
                role="option"
                aria-selected={sel}
                onMouseEnter={() => setActive(i)}
                onClick={() => pick(c.code)}
                className={`${DROPDOWN_ITEM} justify-between ${
                  sel ? DROPDOWN_ITEM_SELECTED : ""
                } ${i === active && !sel ? DROPDOWN_ITEM_ACTIVE : ""}`}
              >
                <span>{c.code}</span>
                <span className="text-gray-500">{c.label}</span>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );

  return (
    <div className="flex h-11 w-full items-center rounded-lg border border-gray-300 bg-transparent shadow-theme-xs focus-within:border-brand-300 dark:border-gray-700 dark:bg-gray-900">
      {selectPosition === "start" && picker}
      <input
        type="tel"
        value={phone}
        onChange={(e) => {
          setPhone(e.target.value);
          onChange?.(e.target.value);
        }}
        placeholder={placeholder}
        aria-label="Số điện thoại"
        className="h-full min-w-0 flex-1 bg-transparent px-4 text-sm text-gray-800 outline-hidden placeholder:text-gray-400 dark:text-white/90"
      />
      {selectPosition === "end" && picker}
    </div>
  );
}
