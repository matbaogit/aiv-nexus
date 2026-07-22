import AppLayout from "@/layout/AppLayout";
import RoleGuard from "@/components/common/RoleGuard";

/**
 * Khu sản phẩm — AppLayout (sidebar + header) + RoleGuard: giả lập phân quyền
 * DEMO theo vai (lib/role.ts) — vai volunteer chỉ ở /onboarding, nav đổi theo vai.
 */
export default function AdminLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <AppLayout>
      <RoleGuard />
      {children}
    </AppLayout>
  );
}
