import type { ReactNode } from "react";
import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });

export const viewport: Viewport = { themeColor: "#f5f5f5" };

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
    <html lang="en" className={inter.variable} suppressHydrationWarning>
      <body>{children}</body>
    </html>
  );
}
