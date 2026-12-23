import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Relief.js demo world",
  description:
    "Starter example for building a 3D game with Relief.js, Next.js, and the embedded Studio editor.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
