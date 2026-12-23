import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Relief.js Auth Multiplayer Example",
  description:
    "Multiplayer authority and reconciliation example built with Relief.js, Colyseus, and Next.js.",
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
