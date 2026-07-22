"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Button from "@/components/ui/button/Button";
import Input from "@/components/form/input/InputField";
import Label from "@/components/form/Label";
import { getRole, setRole, type ViewRole } from "@/lib/role";

/**
 * Chỉ đăng nhập bằng email — KHÔNG đăng ký, KHÔNG Google (Lead chốt 17/07).
 *
 * Auth demo (Nam, đêm 18/07): POST /api/login (route handler FE) kiểm credential
 * demo + set cookie httpOnly; middleware.ts chặn page route chưa đăng nhập.
 * Đây là demo gate — không phải security boundary (xem lib/auth.ts).
 */
export default function LoginForm() {
  const router = useRouter();
  const [email, setEmail] = useState("demo@aiv.org");
  const [password, setPassword] = useState("demodemo");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [selectedRole, setSelectedRole] = useState<ViewRole>("manager");

  useEffect(() => {
    setSelectedRole(getRole());
  }, []);

  const handleRoleChange = (role: ViewRole) => {
    setSelectedRole(role);
    setRole(role);
  };

  const enter = async () => {
    setBusy(true);
    setError(null);
    try {
      // /auth/* chứ KHÔNG phải /api/* — Traefik route PathPrefix(/api) về FastAPI
      const res = await fetch("/auth/login", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => null);
        setError(data?.message ?? "Không đăng nhập được, thử lại giúp mình nhé.");
        return;
      }
      const targetPath = selectedRole === "volunteer" ? "/onboarding" : "/dashboard";
      router.push(targetPath);
      router.refresh();
    } catch {
      setError("Không kết nối được máy chủ, thử lại giúp mình nhé.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="w-full max-w-md">
      {/* Mascot cao BẰNG CẢ CỤM tiêu đề + phụ đề (72px ≈ chiều cao 2 dòng chữ).
          Đặt cao cố định thay vì h-full: ảnh vuông 791px mà h-full thì nó tự
          đẩy container cao vọt lên (phụ thuộc vòng). aria-hidden — thuần trang
          trí, tiêu đề "Đăng nhập" đã nói rõ trang. */}
      <div className="flex items-center gap-4">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/images/user/ma_cost.png"
          alt=""
          aria-hidden="true"
          className="h-[72px] w-[72px] shrink-0 select-none object-contain"
        />
        <div className="flex flex-col justify-center">
          <h1 className="text-title-md font-bold text-gray-900 dark:text-white/90">
            Đăng nhập
          </h1>
          <p className="mt-2 text-gray-500 dark:text-gray-400">
            Vào không gian làm việc AIV Nexus của bạn.
          </p>
        </div>
      </div>

      {/* Role Switcher */}
      <div className="mt-8 flex justify-center">
        <div
          className="flex items-center gap-0.5 rounded-xl border border-gray-200 bg-gray-50 p-0.5 dark:border-gray-800 dark:bg-white/[0.03]"
          role="group"
          aria-label="Chọn vai trò đăng nhập"
        >
          <button
            type="button"
            onClick={() => handleRoleChange("manager")}
            aria-pressed={selectedRole === "manager"}
            className={`rounded-lg px-3 py-1.5 text-theme-xs font-semibold transition-colors cursor-pointer ${
              selectedRole === "manager"
                ? "bg-brand-500 text-white shadow-theme-xs"
                : "text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
            }`}
          >
            Quản lý
          </button>
          <button
            type="button"
            onClick={() => handleRoleChange("volunteer")}
            aria-pressed={selectedRole === "volunteer"}
            className={`rounded-lg px-3 py-1.5 text-theme-xs font-semibold transition-colors cursor-pointer ${
              selectedRole === "volunteer"
                ? "bg-brand-500 text-white shadow-theme-xs"
                : "text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
            }`}
          >
            Nhân viên
          </button>
        </div>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          enter();
        }}
        className="mt-6 space-y-4"
      >
        <div>
          <Label htmlFor="l-email">Email</Label>
          <Input
            id="l-email"
            type="email"
            placeholder="ban@aiv.org"
            defaultValue="demo@aiv.org"
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>
        <div>
          <Label htmlFor="l-pass">Mật khẩu</Label>
          <Input
            id="l-pass"
            type="password"
            defaultValue="demodemo"
            onChange={(e) => setPassword(e.target.value)}
          />
        </div>

        {error && (
          <p role="alert" className="text-theme-sm text-error-500">
            {error}
          </p>
        )}

        <Button type="submit" fullWidth size="lg" disabled={busy}>
          {busy ? "Đang đăng nhập…" : "Đăng nhập"}
        </Button>
      </form>
    </div>
  );
}
