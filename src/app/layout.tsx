// The root layout wraps every page. Anything here (fonts, <html>, <body>)
// shows up on all screens.
import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Andrea's Cakes",
  description: "Orders, baking and deliveries",
  appleWebApp: { capable: true, title: "Cakes" },
};

export const viewport: Viewport = {
  themeColor: "#db2777",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full bg-pink-50 text-gray-900">{children}</body>
    </html>
  );
}
