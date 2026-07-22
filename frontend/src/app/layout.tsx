import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { ThemeProvider } from "@/context/ThemeContext";
import "./globals.css";

const inter = Inter({
  /* vietnamese: bắt buộc — thiếu subset này thì chữ có dấu (ắ, ệ, ỗ) rơi về
     font hệ thống, và cả UI lộ ra hai font lẫn lộn. */
  subsets: ["latin", "vietnamese"],
  variable: "--font-inter-loaded",
});

export const metadata: Metadata = {
  title: "AIV Nexus",
  description:
    "Trí nhớ tổ chức cho AIV — cấu trúc hoá update, phát hiện blocker ẩn, trả lời kèm bằng chứng.",
  icons: { icon: "/logo-icon.svg" },
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    /* Biến font PHẢI nằm trên <html>, không phải <body>.
       globals.css khai --font-inter: var(--font-inter-loaded), … ở :root.
       Custom property được giải ngay tại nơi KHAI BÁO, nên nếu
       --font-inter-loaded chỉ có ở <body> thì tại :root nó chưa tồn tại →
       --font-inter thành invalid, và giá trị invalid đó kế thừa xuống cả cây.
       Hậu quả: toàn app im lặng rơi về font hệ thống, build vẫn xanh. */
    <html lang="vi" className={inter.variable} suppressHydrationWarning>
      <body className="dark:bg-gray-900">
        <ThemeProvider>{children}</ThemeProvider>
      </body>
    </html>
  );
}
