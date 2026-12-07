import type { Metadata, Viewport } from "next";
import { GeistSans } from "geist/font/sans";
import { GeistMono } from "geist/font/mono";
import { preconnect } from "react-dom";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Mourya Ila — DOP", template: "%s — Mourya Ila" },
  description: "Selected work: commercials, music videos, web series and short films.",
};

export const viewport: Viewport = { themeColor: "#0a0a09" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  preconnect("https://i.ytimg.com");
  return (
    <html lang="en" className={`${GeistSans.variable} ${GeistMono.variable}`}>
      <body className="grain min-h-dvh">{children}</body>
    </html>
  );
}
