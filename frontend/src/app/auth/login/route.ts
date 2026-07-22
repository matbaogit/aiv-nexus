import { NextResponse } from "next/server";

import { SESSION_COOKIE, checkCredentials, createSession } from "@/lib/auth";

export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  if (!checkCredentials(body.email, body.password)) {
    return NextResponse.json(
      { message: "Email hoặc mật khẩu chưa đúng." },
      { status: 401 },
    );
  }

  const res = NextResponse.json({ ok: true });
  res.cookies.set(SESSION_COOKIE, await createSession(), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 48, // 48h — hết hackathon là hết hạn
  });
  return res;
}
