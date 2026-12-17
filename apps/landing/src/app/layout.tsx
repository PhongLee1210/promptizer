import type { ReactNode } from "react";
import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque, Kalam } from "next/font/google";
import "./globals.css";

const bricolage = Bricolage_Grotesque({ subsets: ["latin"], variable: "--font-bricolage", display: "swap" });
const kalam = Kalam({ subsets: ["latin"], weight: ["400", "700"], variable: "--font-kalam", display: "swap" });

export const viewport: Viewport = { themeColor: "#E8EDF4" };

const TITLE = "Promptizer: messy prompt in, clear prompt out";
const DESCRIPTION =
  "A Chrome extension that rewrites a messy prompt into one clear paragraph, on your device with Gemini Nano. Nothing is uploaded and nothing is sent for you.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  applicationName: "Promptizer",
  keywords: ["prompt rewriter", "Chrome extension", "Gemini Nano", "on-device AI", "ChatGPT prompt", "prompt cleaner"],
  openGraph: { type: "website", siteName: "Promptizer", title: TITLE, description: DESCRIPTION },
  twitter: { card: "summary_large_image", title: TITLE, description: DESCRIPTION },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${bricolage.variable} ${kalam.variable}`} suppressHydrationWarning>
      <body>{children}</body>
    </html>
  );
}
