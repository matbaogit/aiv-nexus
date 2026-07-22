import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

import { SESSION_COOKIE, verifySession } from "@/lib/auth";

/** Demo gate (xem lib/auth.ts): chưa đăng nhập → về /login. Chỉ chặn PAGE route. */
export async function middleware(req: NextRequest) {
  const token = req.cookies.get(SESSION_COOKIE)?.value;
  if (await verifySession(token)) return NextResponse.next();

  const url = req.nextUrl.clone();
  url.pathname = "/login";
  url.search = "";
  return NextResponse.redirect(url);
}

export const config = {
  // Loại trừ: /login, /auth/* (login/logout của FE — /api/* bị Traefik route
  // về FastAPI nên KHÔNG đặt route FE dưới đó), /api/* (đi thẳng backend),
  // _next, và mọi file có extension (favicon.ico, login-bg.mp4, ảnh…) —
  // file tĩnh mà redirect thì trang login mất luôn video nền của nó.
  matcher: ["/((?!login|auth/|api/|_next/|.*\\..*).*)"],
};
