import Link from "next/link";
import DsSidebar from "./DsSidebar";
import DsTopBar from "./DsTopBar";

/**
 * Vỏ RIÊNG của AIV Design System — cố ý nằm NGOÀI route group (admin).
 *
 * Trước đây nó nằm trong (admin) nên ăn theo AppLayout của sản phẩm và bị HAI
 * sidebar lồng nhau. Tách ra rồi thì vòng đời độc lập, người demo không lỡ
 * lạc vào, và nó đọc như một thư viện thật.
 *
 * Khung thì bám ĐÚNG sản phẩm: sidebar cố định 290px bên trái + nội dung thụt
 * vào `lg:ml-[290px]` — y như AppLayout.
 */
export default function DesignSystemLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <div className="min-h-screen">
      <DsSidebar />

      <div className="lg:ml-[290px]">
        <DsTopBar />

        <div className="mx-auto max-w-(--breakpoint-2xl) p-4 md:p-6">
          {children}

          <footer className="mt-16 border-t border-gray-200 pt-6 dark:border-gray-800">
            <p className="text-theme-xs text-gray-500">
              AIV Design System · Tailwind CSS + hệ thống nhận diện AIV Nexus ·{" "}
              <Link
                href="/"
                className="text-brand-500 underline hover:text-brand-600"
              >
                Về sản phẩm
              </Link>
            </p>
          </footer>
        </div>
      </div>
    </div>
  );
}
