"use client";

import type React from "react";
import { useEffect, useRef } from "react";
import { DROPDOWN_PANEL } from "./panel";

interface DropdownProps {
  isOpen: boolean;
  onClose: () => void;
  children: React.ReactNode;
  className?: string;
}

export const Dropdown: React.FC<DropdownProps> = ({
  isOpen,
  onClose,
  children,
  className = "",
}) => {
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node) &&
        !(event.target as HTMLElement).closest(".dropdown-toggle")
      ) {
        onClose();
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [onClose]);

  if (!isOpen) return null;

  return (
    <div
      ref={dropdownRef}
      /* DROPDOWN_PANEL là nguồn chung với Select / MultiSelect / PhoneInput.
         Đừng chép class ra đây — bốn chỗ bung xuống mà lệch nhau là lỗi cũ. */
      className={`${DROPDOWN_PANEL} right-0 ${className}`}
    >
      {children}
    </div>
  );
};