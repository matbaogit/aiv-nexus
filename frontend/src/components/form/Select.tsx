"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { ChevronDownIcon } from "@/icons";
import {
  DROPDOWN_PANEL,
  DROPDOWN_SCROLL,
  DROPDOWN_ITEM,
  DROPDOWN_ITEM_ACTIVE,
  DROPDOWN_ITEM_SELECTED,
  DROPDOWN_TRIGGER,
} from "@/components/ui/dropdown/panel";

interface Option {
  value: string;
  label: string;
  disabled?: boolean;
}

interface SelectProps {
  options: Option[];
  placeholder?: string;
  onChange: (value: string) => void;
  className?: string;
  defaultValue?: string;
  disabled?: boolean;
  /** Tên field khi submit form — render ra input ẩn. */
  name?: string;
  error?: boolean;
}

/**
 * Ô chọn một giá trị. Dùng CHUNG panel với Dropdown và MultiSelect.
 *
 * ⚠ ĐÁNH ĐỔI: bản trước dùng <select> gốc. Ô gốc cho sẵn picker của điện thoại
 * và toàn bộ a11y miễn phí, nhưng phần bung xuống do HỆ ĐIỀU HÀNH vẽ — không
 * style được chút nào. Nên ba ô nhập cạnh nhau bung ra ba kiểu khác hẳn.
 *
 * Đổi sang listbox tự vẽ là đổi lấy tính đồng bộ, và cái giá là PHẢI tự làm
 * lại bàn phím cho đủ. Đã làm: ↑ ↓ Home End Enter Space Esc Tab + gõ chữ để
 * nhảy. Bỏ bất kỳ cái nào là ô này TỆ HƠN <select> gốc.
 */
export default function Select({
  options,
  placeholder = "Chọn một mục",
  onChange,
  className = "",
  defaultValue = "",
  disabled = false,
  name,
  error = false,
}: SelectProps) {
  const [open, setOpen] = useState(false);
  const [value, setValue] = useState(defaultValue);
  const [active, setActive] = useState(-1);
  const rootRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const uid = useId();

  const selected = useMemo(
    () => options.find((o) => o.value === value),
    [options, value],
  );

  /* Gõ chữ để nhảy tới mục — thứ <select> gốc có sẵn. Thiếu nó thì list 20
     mục phải bấm ↓ hai chục lần. Reset sau 500ms im lặng. */
  const typed = useRef("");
  const typedTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (!open) return;
    const onDocClick = (e: MouseEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, [open]);

  /* Cuộn mục đang trỏ vào tầm nhìn — không có thì bấm ↓ tới mục thứ 10 là nó
     nằm ngoài panel, người dùng tưởng đứng máy. */
  useEffect(() => {
    if (!open || active < 0) return;
    const el = listRef.current?.children[active] as HTMLElement | undefined;
    el?.scrollIntoView({ block: "nearest" });
  }, [active, open]);

  const commit = (i: number) => {
    const o = options[i];
    if (!o || o.disabled) return;
    setValue(o.value);
    onChange(o.value);
    setOpen(false);
  };

  const move = (dir: 1 | -1) => {
    setActive((cur) => {
      let i = cur;
      for (let n = 0; n < options.length; n++) {
        i = (i + dir + options.length) % options.length;
        if (!options[i].disabled) return i;
      }
      return cur;
    });
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (disabled) return;

    if (!open && ["ArrowDown", "ArrowUp", "Enter", " "].includes(e.key)) {
      e.preventDefault();
      setOpen(true);
      setActive(options.findIndex((o) => o.value === value && !o.disabled));
      return;
    }
    if (!open) return;

    switch (e.key) {
      case "ArrowDown":
        e.preventDefault();
        move(1);
        break;
      case "ArrowUp":
        e.preventDefault();
        move(-1);
        break;
      case "Home":
        e.preventDefault();
        setActive(options.findIndex((o) => !o.disabled));
        break;
      case "End":
        e.preventDefault();
        setActive(options.map((o) => !o.disabled).lastIndexOf(true));
        break;
      case "Enter":
      case " ":
        e.preventDefault();
        commit(active);
        break;
      case "Escape":
        e.preventDefault();
        setOpen(false);
        break;
      case "Tab":
        /* KHÔNG chặn Tab — người dùng phải rời được ô. Chỉ đóng panel. */
        setOpen(false);
        break;
      default:
        if (e.key.length === 1) {
          typed.current += e.key.toLowerCase();
          if (typedTimer.current) clearTimeout(typedTimer.current);
          typedTimer.current = setTimeout(() => {
            typed.current = "";
          }, 500);
          const i = options.findIndex(
            (o) =>
              !o.disabled && o.label.toLowerCase().startsWith(typed.current),
          );
          if (i >= 0) setActive(i);
        }
    }
  };

  return (
    <div ref={rootRef} className="relative">
      {/* Giá trị cho form submit — listbox tự vẽ không tự gửi gì cả. */}
      {name && <input type="hidden" name={name} value={value} />}

      <button
        type="button"
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={`${uid}-list`}
        aria-activedescendant={
          open && active >= 0 ? `${uid}-opt-${active}` : undefined
        }
        aria-invalid={error || undefined}
        disabled={disabled}
        onClick={() => {
          if (disabled) return;
          setOpen((v) => !v);
          setActive(options.findIndex((o) => o.value === value));
        }}
        onKeyDown={onKeyDown}
        className={`${DROPDOWN_TRIGGER} ${error ? "border-error-500" : ""} ${
          disabled
            ? "cursor-not-allowed bg-gray-100 opacity-40 dark:bg-gray-800"
            : ""
        } ${className}`}
      >
        <span
          className={
            selected
              ? "truncate text-gray-800 dark:text-white/90"
              : "truncate text-gray-400"
          }
        >
          {selected?.label ?? placeholder}
        </span>
        <ChevronDownIcon
          className={`shrink-0 text-gray-500 transition-transform duration-200 ${
            open ? "rotate-180" : ""
          }`}
        />
      </button>

      {open && (
        <ul
          ref={listRef}
          id={`${uid}-list`}
          role="listbox"
          className={`${DROPDOWN_PANEL} ${DROPDOWN_SCROLL} left-0 w-full`}
        >
          {options.map((o, i) => {
            const isSel = o.value === value;
            return (
              <li
                key={o.value}
                id={`${uid}-opt-${i}`}
                role="option"
                aria-selected={isSel}
                aria-disabled={o.disabled || undefined}
                onMouseEnter={() => !o.disabled && setActive(i)}
                onClick={() => commit(i)}
                className={`${DROPDOWN_ITEM} ${
                  isSel ? DROPDOWN_ITEM_SELECTED : ""
                } ${i === active && !isSel ? DROPDOWN_ITEM_ACTIVE : ""} ${
                  o.disabled ? "cursor-not-allowed opacity-40" : ""
                }`}
              >
                {o.label}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
