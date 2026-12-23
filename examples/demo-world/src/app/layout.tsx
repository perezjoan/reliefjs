import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Relief.js Demo: Walk a 3D City in Your Browser",
  description:
    "Walk or fly a drone over Place des Vosges in Paris, with its buildings, data, sun and shade, or explore a street at night. Free and open source, no install.",
};

// Before the page is drawn: an address that names a world goes straight to "Loading".
const FIRST = `if(/[?&]world=\\w/.test(location.search))document.documentElement.classList.add("in-world")`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: FIRST }} />
      </head>
      <body className="bg-[#070e1f]">{children}</body>
    </html>
  );
}
