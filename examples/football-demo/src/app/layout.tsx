import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Football Demo",
  description: "1v1 football example built with Relief.js and Next.js.",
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
