import "@/styles/globals.css";

import type { Metadata } from "next";
import type { ReactNode } from "react";

import { Toaster } from "@/components/organisms/Toaster";
import { QueryProvider } from "@/lib/query/QueryProvider";
import { ReactAriaProvider } from "@/lib/react-aria/ReactAriaProvider";

export const metadata: Metadata = {
  title: { default: "BookShelf", template: "%s · BookShelf" },
  description: "Hệ thống quản lý thư viện",
};

type RootLayoutProps = {
  children: ReactNode;
};

export default function RootLayout({ children }: RootLayoutProps) {
  return (
    <html lang="vi">
      <body>
        <QueryProvider>
          <ReactAriaProvider>
            {children}
            <Toaster />
          </ReactAriaProvider>
        </QueryProvider>
      </body>
    </html>
  );
}
