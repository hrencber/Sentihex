import type { Metadata, Viewport } from "next";
import { Poppins } from "next/font/google";
import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";
import "./globals.css";
import ServiceWorkerRegister from "@/components/ServiceWorkerRegister";
import { Toaster } from "@/components/ui/sonner";

// Kurumsal yazı tipi: her yerde Poppins (Türkçe karakterler için latin-ext)
const poppins = Poppins({
  variable: "--font-sans",
  subsets: ["latin", "latin-ext"],
  weight: ["300", "400", "500", "600", "700"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "Sentihex",
  description: "Sentihex — Security Awareness Training Platform",
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Sentihex",
  },
  icons: {
    // /favicon.ico, src/app/favicon.ico'dan otomatik eklenir
    icon: [{ url: "/icon.svg", type: "image/svg+xml" }],
    apple: "/apple-icon.png",
  },
};

export const viewport: Viewport = {
  themeColor: "#19a5d3",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
  lang="en"
  className={`${poppins.variable} h-full antialiased`}
>
  <body className="min-h-full flex flex-col">
    <ServiceWorkerRegister />
    {children}

    <Toaster />
    <Analytics />
    <SpeedInsights />
  </body>
</html>
  );
}
