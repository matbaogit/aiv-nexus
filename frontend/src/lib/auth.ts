/**
 * Session demo — DEMO GATE, KHÔNG PHẢI security boundary (MVP.md: auth đầy đủ
 * là out-of-scope; API backend vẫn public cho BGK/acceptance curl thẳng).
 *
 * Token = HMAC-SHA256(secret, payload cố định) qua Web Crypto — chạy được ở CẢ
 * route handler (Node) lẫn middleware (edge runtime); không dựa vào biến nhớ
 * chung giữa 2 runtime. Credential demo (demo@aiv.org/demodemo) CỐ Ý công khai
 * cho BGK đăng nhập chấm bài — chỉ SECRET ký cookie là lấy từ env thật.
 */

const SECRET = process.env.DEMO_SESSION_SECRET ?? "aiv-demo-doi-secret-nay-trong-env";
const EMAIL = process.env.DEMO_LOGIN_EMAIL ?? "demo@aiv.org";
const PASSWORD = process.env.DEMO_LOGIN_PASSWORD ?? "demodemo";

export const SESSION_COOKIE = "aiv_session";
const PAYLOAD = "aiv-demo-session-v1";

export function checkCredentials(email: unknown, password: unknown): boolean {
  return email === EMAIL && password === PASSWORD;
}

async function hmacHex(payload: string): Promise<string> {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw", enc.encode(SECRET), { name: "HMAC", hash: "SHA-256" }, false, ["sign"],
  );
  const sig = await crypto.subtle.sign("HMAC", key, enc.encode(payload));
  return Array.from(new Uint8Array(sig))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

export async function createSession(): Promise<string> {
  return hmacHex(PAYLOAD);
}

export async function verifySession(token: string | undefined): Promise<boolean> {
  if (!token) return false;
  return token === (await hmacHex(PAYLOAD));
}
