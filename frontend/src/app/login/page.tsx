import type { Metadata } from "next";
import LoginForm from "./LoginForm";

export const metadata: Metadata = {
  title: "Đăng nhập · AIV Nexus",
};

export default function LoginPage() {
  return (
    <div className="flex min-h-screen">
      {/* TRÁI: khung đăng nhập/đăng ký. Chiếm hết chiều rộng trên mobile. */}
      <div className="flex w-full flex-col bg-white px-6 py-10 dark:bg-gray-900 sm:px-12 lg:w-[46%] lg:px-16">
        <div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            className="h-8 w-auto dark:hidden"
            src="/logo.svg"
            alt="AIV Nexus"
          />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            className="hidden h-8 w-auto dark:block"
            src="/logo-dark.svg"
            alt="AIV Nexus"
          />
        </div>
        <div className="flex flex-1 flex-col justify-center">
          <LoginForm />
        </div>
      </div>

      {/* PHẢI: video nền. Ẩn trên mobile — không ai xem video nền trên điện
          thoại, mà nó là 8.6MB tải phí băng thông. */}
      <div className="relative hidden overflow-hidden lg:block lg:flex-1">
        <video
          className="absolute inset-0 h-full w-full object-cover"
          /* Self-host trong public/ — KHÔNG hotlink CDN.
             Lý do đổi lại: hotlink chỉ tải được trên mạng nào tới được
             pikaso.cdnpk.net. Máy user thấy nền tím (poster) vì mạng của họ
             không tới được CDN. Self-host thì video phục vụ từ chính origin
             localhost đang mở → browser nào cũng tải được, và chạy offline.
             Đánh đổi: +8.6MB trong public/. */
          src="/login-bg.mp4"
          autoPlay
          loop
          muted
          playsInline
          aria-hidden="true"
        />
      </div>
    </div>
  );
}
