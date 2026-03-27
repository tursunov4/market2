import type { ReactNode } from "react";
import "./globals.css";

export const metadata = {
  title: "Market Monitor",
  description: "Market monitoring",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="uz" suppressHydrationWarning>
      <body>{children}</body>
    </html>
  );
}
