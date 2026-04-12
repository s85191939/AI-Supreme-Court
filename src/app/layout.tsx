import type { Metadata } from "next";
import "./globals.css";
import { CRTOverlay } from "@/components/ui/CRTOverlay";

export const metadata: Metadata = {
  title: "AI Supreme Court - The Game",
  description: "An interactive RPG simulation of the U.S. Supreme Court powered by AI",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full">
      <body className="h-screen overflow-hidden bg-[#05060f]">
        <CRTOverlay />
        {children}
      </body>
    </html>
  );
}
