"use client";

import type { FC, InputHTMLAttributes } from "react";
import { useId } from "react";

export interface InputProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, "size"> {
  /** Viền xanh + hint xanh. */
  success?: boolean;
  /** Viền đỏ + hint đỏ + aria-invalid. */
  error?: boolean;
  /** Dòng dưới ô — khi lỗi thì nói CÁCH SỬA, không phải mắng. */
  hint?: string;
}

const Input: FC<InputProps> = ({
  type = "text",
  id,
  className = "",
  disabled = false,
  success = false,
  error = false,
  hint,
  ...rest
}) => {
  /* id cho hint để nối với input. useId đảm bảo không đụng nhau kể cả khi
     trang có 10 ô, và khớp giữa server với client (không có nó là hydration
     mismatch). */
  const hintId = `${useId()}-hint`;

  let inputClasses = `h-11 w-full appearance-none rounded-lg border px-4 py-2.5 text-sm shadow-theme-xs placeholder:text-gray-400 focus:outline-hidden focus:ring-3 dark:bg-gray-900 dark:text-white/90 dark:placeholder:text-white/30 ${className}`;

  if (disabled) {
    inputClasses += ` cursor-not-allowed border-gray-300 bg-gray-100 text-gray-500 opacity-40 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-400`;
  } else if (error) {
    inputClasses += ` border-error-500 focus:border-error-300 focus:ring-error-500/20 dark:border-error-500 dark:text-error-400 dark:focus:border-error-800`;
  } else if (success) {
    inputClasses += ` border-success-500 focus:border-success-300 focus:ring-success-500/20 dark:border-success-500 dark:text-success-400 dark:focus:border-success-800`;
  } else {
    inputClasses += ` border-gray-300 bg-transparent text-gray-800 focus:border-brand-300 focus:ring-brand-500/20 dark:border-gray-700 dark:text-white/90 dark:focus:border-brand-800`;
  }

  return (
    <div className="relative">
      <input
        type={type}
        id={id}
        disabled={disabled}
        /* Trước đây lỗi CHỈ là màu đỏ — người mù màu và người dùng screen
           reader không hề biết ô đang lỗi. Hai thuộc tính dưới đây mới là thứ
           báo cho họ; màu chỉ dành cho người nhìn thấy. */
        aria-invalid={error || undefined}
        aria-describedby={hint ? hintId : undefined}
        className={inputClasses}
        {...rest}
      />

      {hint && (
        <p
          id={hintId}
          className={`mt-1.5 text-xs ${
            error
              ? "text-error-500"
              : success
                ? "text-success-500"
                : "text-gray-500"
          }`}
        >
          {hint}
        </p>
      )}
    </div>
  );
};

export default Input;
