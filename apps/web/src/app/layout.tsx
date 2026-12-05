import "@/styles/globals.css";

import type { Metadata } from "next";
import type { ReactNode } from "react";

import { QueryProvider } from "@/lib/query/QueryProvider";

export const metadata: Metadata = {
  title: "BookShelf",
  description: "Hệ thống quản lý thư viện",
};

type RootLayoutProps = {
  children: ReactNode;
};

export default function RootLayout({ children }: RootLayoutProps) {
  return (
    <html lang="vi">
      <body>
        <QueryProvider>{children}</QueryProvider>
      </body>
    </html>
  );
}
