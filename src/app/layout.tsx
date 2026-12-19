import type { Metadata, Viewport } from "next";
import { I18nProvider } from "@/components/I18nProvider";
import { AppHeader } from "@/components/AppHeader";
import "./globals.css";

export const metadata: Metadata = {
  title: "Kaihi — 会費回収・支払い管理",
  description:
    "ログイン不要で使える2ステップ会費管理アプリ。参加者が支払い報告、幹事が4桁PINで入金確認。",
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Kaihi",
  },
  icons: {
    icon: [
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [
      { url: "/icons/apple-touch-icon.png", sizes: "180x180", type: "image/png" },
    ],
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  themeColor: "#4f46e5",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ja">
      <body className="min-h-screen bg-slate-50 text-slate-900 antialiased">
        <I18nProvider>
          <div className="flex min-h-screen flex-col">
            <AppHeader />
            <main className="mx-auto w-full max-w-3xl has-[.seating-planner]:max-w-[1800px] has-[.seating-planner]:pt-0 flex-1 px-4 pb-16 pt-6">
              {children}
            </main>
            <footer className="relative z-10 border-t border-slate-200/70 bg-white/60 py-5 text-center text-xs text-slate-400 backdrop-blur-xs">
              Kaihi — Simple 2-Step Group Fee Collection
            </footer>
          </div>
        </I18nProvider>
      </body>
    </html>
  );
}
