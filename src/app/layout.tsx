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
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Press+Start+2P&family=VT323&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="h-screen overflow-hidden bg-[#05060f]">
        <CRTOverlay />
        {children}
      </body>
    </html>
  );
}
