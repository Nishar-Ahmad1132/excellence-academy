import type { Metadata, Viewport } from "next";
import "./globals.css";
import { ToastProvider } from "@/components/ui/toast";

export const metadata: Metadata = {
  title: "Excellence Academy – The Path to Success | KG to 12th Coaching Classes",
  description:
    "Excellence Academy in Titwala East (Director: Istekhar Ahmad). Maharashtra State Board coaching for KG to 12th Standard with regular test series, doubt solving, and individual progress tracking.",
  manifest: "/manifest.json",
  icons: {
    icon: "/images/logo-seal.svg",
  },
};

export const viewport: Viewport = {
  themeColor: "#0A1E46",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-scroll-behavior="smooth" suppressHydrationWarning className="h-full antialiased">
      <body className="min-h-full flex flex-col bg-[#F8FBFF] text-[#0A1E46]">
        <ToastProvider>{children}</ToastProvider>
      </body>
    </html>
  );
}
