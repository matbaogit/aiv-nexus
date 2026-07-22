"use client";

import { useState } from "react";
import { Dropdown } from "@/components/ui/dropdown/Dropdown";
import { DropdownItem } from "@/components/ui/dropdown/DropdownItem";
import Button from "@/components/ui/button/Button";
import {
  ChevronDownIcon,
  UserCircleIcon,
  BoxCubeIcon,
  InfoIcon,
  FolderIcon,
  TrashBinIcon,
  PlugInIcon,
} from "@/icons";

/* Class dùng chung cho item — gom lại một chỗ để 4 demo không trôi khỏi nhau. */
const ITEM =
  "flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-theme-sm text-gray-700 hover:bg-gray-100 hover:text-gray-800 dark:text-gray-400 dark:hover:bg-white/[0.05] dark:hover:text-gray-200";

const ICON = "text-gray-500 dark:text-gray-400";

/** Đường kẻ ngăn nhóm. Không phải trang trí — nó nói "nhóm dưới khác loại". */
function Divider() {
  return <div className="my-1.5 h-px bg-gray-200 dark:bg-gray-700" />;
}

/**
 * Nút mở + panel. Mũi tên xoay theo trạng thái nên nhìn là biết đang mở hay đóng.
 * class "dropdown-toggle" là bắt buộc: Dropdown dùng nó để phân biệt click ra
 * ngoài với click vào chính nút mở — thiếu nó thì bấm nút lần 2 panel không đóng.
 */
function Trigger({
  label,
  isOpen,
  onClick,
}: {
  label: string;
  isOpen: boolean;
  onClick: () => void;
}) {
  return (
    <Button
      onClick={onClick}
      className="dropdown-toggle"
      aria-expanded={isOpen}
      aria-haspopup="menu"
      endIcon={
        <ChevronDownIcon
          className={`transition-transform duration-200 ${
            isOpen ? "rotate-180" : ""
          }`}
        />
      }
    >
      {label}
    </Button>
  );
}

export function DefaultDropdown() {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);

  return (
    <div className="relative inline-block">
      <Trigger label="Account Menu" isOpen={open} onClick={() => setOpen(!open)} />
      <Dropdown isOpen={open} onClose={close} className="left-0 w-56 p-2">
        <ul className="flex flex-col">
          {["Edit Profile", "Account Settings", "License", "Support"].map((t) => (
            <li key={t}>
              <DropdownItem onItemClick={close} baseClassName={ITEM}>
                {t}
              </DropdownItem>
            </li>
          ))}
        </ul>
      </Dropdown>
    </div>
  );
}

export function DropdownWithDivider() {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);

  return (
    <div className="relative inline-block">
      <Trigger label="Options" isOpen={open} onClick={() => setOpen(!open)} />
      <Dropdown isOpen={open} onClose={close} className="left-0 w-56 p-2">
        <ul className="flex flex-col">
          <li>
            <DropdownItem onItemClick={close} baseClassName={ITEM}>
              Edit profile
            </DropdownItem>
          </li>
          <li>
            <DropdownItem onItemClick={close} baseClassName={ITEM}>
              Settings
            </DropdownItem>
          </li>
        </ul>
        <Divider />
        <ul className="flex flex-col">
          <li>
            <DropdownItem onItemClick={close} baseClassName={ITEM}>
              Files
            </DropdownItem>
          </li>
          <li>
            <DropdownItem onItemClick={close} baseClassName={ITEM}>
              Support
            </DropdownItem>
          </li>
        </ul>
        <Divider />
        <DropdownItem
          onItemClick={close}
          baseClassName={`${ITEM} text-error-500 hover:bg-error-50 hover:text-error-600 dark:text-error-400 dark:hover:bg-error-500/10`}
        >
          Delete
        </DropdownItem>
      </Dropdown>
    </div>
  );
}

export function DropdownWithIcon() {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);

  return (
    <div className="relative inline-block">
      <Trigger label="Account Menu" isOpen={open} onClick={() => setOpen(!open)} />
      <Dropdown isOpen={open} onClose={close} className="left-0 w-56 p-2">
        <ul className="flex flex-col">
          <li>
            <DropdownItem onItemClick={close} baseClassName={ITEM}>
              <UserCircleIcon className={ICON} />
              Edit profile
            </DropdownItem>
          </li>
          <li>
            <DropdownItem onItemClick={close} baseClassName={ITEM}>
              <BoxCubeIcon className={ICON} />
              Settings
            </DropdownItem>
          </li>
          <li>
            <DropdownItem onItemClick={close} baseClassName={ITEM}>
              <InfoIcon className={ICON} />
              Support
            </DropdownItem>
          </li>
        </ul>
        <Divider />
        <DropdownItem onItemClick={close} baseClassName={ITEM}>
          <PlugInIcon className={ICON} />
          Sign out
        </DropdownItem>
      </Dropdown>
    </div>
  );
}

export function DropdownWithIconAndDivider() {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);

  return (
    <div className="relative inline-block">
      <Trigger label="Options" isOpen={open} onClick={() => setOpen(!open)} />
      <Dropdown isOpen={open} onClose={close} className="left-0 w-56 p-2">
        <ul className="flex flex-col">
          <li>
            <DropdownItem onItemClick={close} baseClassName={ITEM}>
              <UserCircleIcon className={ICON} />
              Edit profile
            </DropdownItem>
          </li>
          <li>
            <DropdownItem onItemClick={close} baseClassName={ITEM}>
              <BoxCubeIcon className={ICON} />
              Settings
            </DropdownItem>
          </li>
        </ul>
        <Divider />
        <ul className="flex flex-col">
          <li>
            <DropdownItem onItemClick={close} baseClassName={ITEM}>
              <FolderIcon className={ICON} />
              Files
            </DropdownItem>
          </li>
          <li>
            <DropdownItem onItemClick={close} baseClassName={ITEM}>
              <InfoIcon className={ICON} />
              Support
            </DropdownItem>
          </li>
        </ul>
        <Divider />
        {/* Hành động phá huỷ: tách riêng bằng divider + màu error. Để nó dính
            ngay dưới "Support" là kiểu gì cũng có người bấm nhầm. */}
        <DropdownItem
          onItemClick={close}
          baseClassName={`${ITEM} text-error-500 hover:bg-error-50 hover:text-error-600 dark:text-error-400 dark:hover:bg-error-500/10`}
        >
          <TrashBinIcon className="text-error-500" />
          Delete
        </DropdownItem>
      </Dropdown>
    </div>
  );
}
