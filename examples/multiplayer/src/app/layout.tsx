import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Relief.js Multiplayer Example",
  description:
    "Realtime multiplayer platformer example built with Relief.js, Colyseus, and Next.js.",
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
