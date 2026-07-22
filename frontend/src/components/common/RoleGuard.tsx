"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useViewRole, VOLUNTEER_ALLOWED, VOLUNTEER_HOME } from "@/lib/role";

/** Giả lập phân quyền DEMO (client): vai volunteer chỉ ở lại các route cho phép,
    lạc sang trang quản lý → replace về VOLUNTEER_HOME. Chỉ gắn trong (admin)
    layout nên /login không bị đụng; đích redirect nằm trong allowed → không loop. */
export default function RoleGuard() {
  const role = useViewRole();
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    if (role === "volunteer" && !VOLUNTEER_ALLOWED.includes(pathname)) {
      router.replace(VOLUNTEER_HOME);
    }
  }, [role, pathname, router]);

  return null;
}
