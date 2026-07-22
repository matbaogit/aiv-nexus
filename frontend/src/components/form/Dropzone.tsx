"use client";

import { useCallback, useId, useRef, useState } from "react";

export interface DropzoneProps {
  /** vd "image/png,image/jpeg" hoặc ".csv". Bỏ trống = nhận mọi loại. */
  accept?: string;
  multiple?: boolean;
  /** Giới hạn dung lượng mỗi file (byte). */
  maxSize?: number;
  onFiles?: (files: File[]) => void;
  hint?: string;
  disabled?: boolean;
}

function formatSize(n: number) {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(0)} KB`;
  return `${(n / 1024 / 1024).toFixed(1)} MB`;
}

/**
 * Vùng kéo-thả file. Viết bằng drag & drop API gốc, KHÔNG dùng react-dropzone
 * (lib đó nằm trong nhóm DROP — xem docs/UI-INTEGRATION-PLAN.md §1).
 *
 * a11y: kéo-thả KHÔNG dùng được bằng bàn phím, nên bên trong luôn có một
 * <input type="file"> thật. Vùng kéo chỉ là lối tắt cho người dùng chuột —
 * nếu chỉ có mỗi nó thì người dùng bàn phím không upload được gì.
 */
export default function Dropzone({
  accept,
  multiple = false,
  maxSize,
  onFiles,
  hint,
  disabled = false,
}: DropzoneProps) {
  const [over, setOver] = useState(false);
  const [files, setFiles] = useState<File[]>([]);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const id = useId();
  /* dragenter/dragleave bắn cả khi con trỏ đi qua phần tử CON bên trong.
     Đếm depth, nếu không viền sẽ nhấp nháy loạn khi rê qua chữ. */
  const depth = useRef(0);

  const take = useCallback(
    (list: FileList | null) => {
      if (!list) return;
      const arr = Array.from(list);
      if (maxSize) {
        const tooBig = arr.find((f) => f.size > maxSize);
        if (tooBig) {
          setError(
            `“${tooBig.name}” nặng ${formatSize(tooBig.size)} — vượt giới hạn ${formatSize(maxSize)}.`,
          );
          return;
        }
      }
      setError(null);
      setFiles(arr);
      onFiles?.(arr);
    },
    [maxSize, onFiles],
  );

  return (
    <div className="w-full">
      <div
        onDragEnter={(e) => {
          e.preventDefault();
          if (disabled) return;
          depth.current += 1;
          setOver(true);
        }}
        onDragLeave={(e) => {
          e.preventDefault();
          depth.current -= 1;
          if (depth.current <= 0) setOver(false);
        }}
        /* Không có onDragOver + preventDefault thì trình duyệt MỞ file thay vì
           thả vào đây — người dùng mất trắng trang đang làm dở. */
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          depth.current = 0;
          setOver(false);
          if (disabled) return;
          take(e.dataTransfer.files);
        }}
        className={`rounded-2xl border-2 border-dashed p-8 text-center transition-colors ${
          disabled
            ? "cursor-not-allowed border-gray-200 opacity-60 dark:border-gray-800"
            : over
              ? "border-brand-500 bg-brand-50 dark:bg-brand-500/10"
              : "border-gray-300 bg-gray-50 hover:border-brand-400 dark:border-gray-700 dark:bg-white/[0.02]"
        }`}
      >
        <p className="text-theme-sm font-medium text-gray-700 dark:text-gray-300">
          {over ? "Thả file vào đây" : "Kéo file vào đây"}
        </p>
        <p className="mt-1 text-theme-xs text-gray-400">
          hoặc{" "}
          <label
            htmlFor={id}
            className="cursor-pointer rounded font-medium text-brand-500 underline outline-hidden hover:text-brand-600 focus-within:shadow-focus-ring"
          >
            chọn từ máy
          </label>
        </p>
        {hint && <p className="mt-2 text-theme-xs text-gray-400">{hint}</p>}

        <input
          ref={inputRef}
          id={id}
          type="file"
          accept={accept}
          multiple={multiple}
          disabled={disabled}
          onChange={(e) => take(e.target.files)}
          /* sr-only chứ KHÔNG phải display:none — ẩn hẳn thì mất focus bàn phím. */
          className="sr-only"
        />
      </div>

      {error && (
        <p role="alert" className="mt-2 text-theme-xs text-error-500">
          {error}
        </p>
      )}

      {files.length > 0 && (
        <ul className="mt-3 space-y-2">
          {files.map((f) => (
            <li
              key={f.name}
              className="flex items-center justify-between gap-3 rounded-xl border border-gray-200 px-3 py-2 dark:border-gray-800"
            >
              <span className="truncate text-theme-sm text-gray-700 dark:text-gray-300">
                {f.name}
              </span>
              <span className="shrink-0 text-theme-xs text-gray-400">
                {formatSize(f.size)}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
