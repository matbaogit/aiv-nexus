"use client";

import { useState, useRef, useEffect } from "react";
import Input from "@/components/form/input/InputField";

interface DatePickerProps {
  id?: string;
  value: string; // ISO format: yyyy-mm-dd
  onChange: (value: string) => void;
  placeholder?: string;
  min?: string; // ISO format: yyyy-mm-dd
  className?: string;
}

const toISODateString = (date: Date) => {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
};

const formatDMY = (iso: string) => {
  if (!iso) return "";
  const parts = iso.split("-");
  if (parts.length !== 3) return "";
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
};

const getDaysInMonth = (year: number, month: number) => {
  return new Date(year, month + 1, 0).getDate();
};

const getFirstDayOfMonth = (year: number, month: number) => {
  const day = new Date(year, month, 1).getDay();
  // Map Sunday (0) to 6, Monday (1) to 0, Tuesday (2) to 1, etc.
  return day === 0 ? 6 : day - 1;
};

const WEEKDAYS = ["T2", "T3", "T4", "T5", "T6", "T7", "CN"];

export default function DatePicker({
  id,
  value,
  onChange,
  placeholder = "dd/mm/yyyy",
  min,
  className = "",
}: DatePickerProps) {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  // Initialize navigation state with currently selected date or today
  const initialDate = value ? new Date(value) : new Date();
  const [currentMonth, setCurrentMonth] = useState(initialDate.getMonth());
  const [currentYear, setCurrentYear] = useState(initialDate.getFullYear());

  // Close dropdown on click outside
  useEffect(() => {
    const onClickOutside = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", onClickOutside);
    return () => document.removeEventListener("mousedown", onClickOutside);
  }, []);

  // Update navigation month/year when outer value changes
  useEffect(() => {
    if (value) {
      const parts = value.split("-");
      if (parts.length === 3) {
        setCurrentYear(parseInt(parts[0]));
        setCurrentMonth(parseInt(parts[1]) - 1);
      }
    }
  }, [value]);

  const handlePrevMonth = () => {
    if (currentMonth === 0) {
      setCurrentMonth(11);
      setCurrentYear((y) => y - 1);
    } else {
      setCurrentMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (currentMonth === 11) {
      setCurrentMonth(0);
      setCurrentYear((y) => y + 1);
    } else {
      setCurrentMonth((m) => m + 1);
    }
  };

  const handleSelectDay = (date: Date) => {
    const isoString = toISODateString(date);
    if (min && isoString < min) return;
    onChange(isoString);
    setIsOpen(false);
  };

  // Generate 42 days grid cells
  const daysInMonth = getDaysInMonth(currentYear, currentMonth);
  const firstDayIndex = getFirstDayOfMonth(currentYear, currentMonth);

  const prevMonthIndex = currentMonth === 0 ? 11 : currentMonth - 1;
  const prevYear = currentMonth === 0 ? currentYear - 1 : currentYear;
  const daysInPrevMonth = getDaysInMonth(prevYear, prevMonthIndex);

  const cells: { date: Date; isCurrentMonth: boolean; key: string }[] = [];

  // Prev month padding days
  for (let i = firstDayIndex - 1; i >= 0; i--) {
    const d = daysInPrevMonth - i;
    cells.push({
      date: new Date(prevYear, prevMonthIndex, d),
      isCurrentMonth: false,
      key: `prev-${d}`,
    });
  }

  // Current month days
  for (let d = 1; d <= daysInMonth; d++) {
    cells.push({
      date: new Date(currentYear, currentMonth, d),
      isCurrentMonth: true,
      key: `curr-${d}`,
    });
  }

  // Next month padding days to fill 42 cells
  const remaining = 42 - cells.length;
  const nextMonthIndex = currentMonth === 11 ? 0 : currentMonth + 1;
  const nextYear = currentMonth === 11 ? currentYear + 1 : currentYear;
  for (let d = 1; d <= remaining; d++) {
    cells.push({
      date: new Date(nextYear, nextMonthIndex, d),
      isCurrentMonth: false,
      key: `next-${d}`,
    });
  }

  return (
    <div ref={containerRef} className={`relative w-full ${className}`}>
      {/* Input Trigger */}
      <div className="relative cursor-pointer" onClick={() => setIsOpen(!isOpen)}>
        <Input
          id={id}
          type="text"
          readOnly
          value={formatDMY(value)}
          placeholder={placeholder}
          className="pr-10 cursor-pointer select-none bg-white dark:bg-gray-900 border-gray-300 dark:border-gray-700"
        />
        <div className="absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none text-gray-400 dark:text-gray-500">
          <svg className="h-4.5 w-4.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
          </svg>
        </div>
      </div>

      {/* Calendar Dropdown */}
      {isOpen && (
        <div className="absolute left-0 z-9999 top-full mt-2 sm:left-full sm:top-1/2 sm:-translate-y-1/2 sm:mt-0 sm:ml-3 w-72 rounded-2xl border border-gray-100 bg-white p-4 shadow-theme-lg outline-hidden dark:border-gray-800 dark:bg-gray-950">
          {/* Header */}
          <div className="flex items-center justify-between pb-3">
            <button
              type="button"
              onClick={handlePrevMonth}
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-gray-100 text-gray-500 transition hover:bg-gray-50 dark:border-gray-800 dark:text-gray-400 dark:hover:bg-white/5"
            >
              <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 20 20">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12.5 15l-5-5 5-5" />
              </svg>
            </button>
            <span className="text-theme-sm font-semibold text-gray-700 dark:text-gray-200">
              Tháng {currentMonth + 1} {currentYear}
            </span>
            <button
              type="button"
              onClick={handleNextMonth}
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-gray-100 text-gray-500 transition hover:bg-gray-50 dark:border-gray-800 dark:text-gray-400 dark:hover:bg-white/5"
            >
              <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 20 20">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M7.5 15l5-5-5-5" />
              </svg>
            </button>
          </div>

          {/* Weekday Headers */}
          <div className="grid grid-cols-7 gap-1 text-center text-theme-xs font-bold text-gray-400 dark:text-gray-500 pb-2">
            {WEEKDAYS.map((day) => (
              <div key={day} className="py-1">
                {day}
              </div>
            ))}
          </div>

          {/* Days Grid */}
          <div className="grid grid-cols-7 gap-1">
            {cells.map((cell) => {
              const cellIso = toISODateString(cell.date);
              const isSelected = value === cellIso;
              const isDisabled = min ? cellIso < min : false;
              
              let btnClass = "h-8 w-8 flex items-center justify-center text-theme-xs rounded-lg transition-all ";
              if (isSelected) {
                btnClass += "bg-brand-500 text-white font-semibold";
              } else if (isDisabled) {
                btnClass += "text-gray-300 dark:text-gray-700 cursor-not-allowed";
              } else if (!cell.isCurrentMonth) {
                btnClass += "text-gray-400 dark:text-gray-600 hover:bg-gray-50 dark:hover:bg-white/5";
              } else {
                btnClass += "text-gray-700 dark:text-gray-300 hover:bg-brand-50 hover:text-brand-600 dark:hover:bg-brand-950/20 dark:hover:text-brand-400";
              }

              return (
                <button
                  key={cell.key}
                  type="button"
                  disabled={isDisabled}
                  onClick={() => handleSelectDay(cell.date)}
                  className={btnClass}
                >
                  {cell.date.getDate()}
                </button>
              );
            })}
          </div>

          {/* Footer */}
          <div className="flex justify-between border-t border-gray-100 pt-3 mt-3 dark:border-gray-800">
            <button
              type="button"
              onClick={() => {
                onChange("");
                setIsOpen(false);
              }}
              className="text-theme-xs font-medium text-gray-400 hover:text-error-500 transition-colors"
            >
              Xóa
            </button>
            <button
              type="button"
              onClick={() => {
                handleSelectDay(new Date());
              }}
              className="text-theme-xs font-medium text-brand-600 hover:text-brand-500 dark:text-brand-400 transition-colors"
            >
              Hôm nay
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
