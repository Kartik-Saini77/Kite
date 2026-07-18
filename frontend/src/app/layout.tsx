/**
 * Root layout for the Kite application.
 *
 * Sets up the Inter font, dark theme, global styles, and persistent
 * layout shell (Navbar + Sidebar) that wraps all pages.
 */

import type { Metadata } from "next";
import { Inter } from "next/font/google";

import Navbar from "@/components/Navbar";
import Sidebar from "@/components/Sidebar";

import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Kite — Video Conferencing",
  description:
    "Kite is a modern video conferencing platform for seamless online meetings.",
  keywords: ["video conferencing", "meetings", "kite", "zoom clone"],
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={`${inter.variable} dark`}>
      <body className="min-h-[100dvh] bg-zinc-950 text-zinc-100 antialiased">
        <div className="flex min-h-[100dvh] flex-col">
          <Navbar />
          <div className="flex flex-1">
            <Sidebar />
            <main className="flex-1 flex flex-col overflow-auto">{children}</main>
          </div>
        </div>
      </body>
    </html>
  );
}
