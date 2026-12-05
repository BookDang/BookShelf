"use client";

import { useRouter } from "next/navigation";
import type { ReactNode } from "react";
import { I18nProvider, RouterProvider } from "react-aria-components";

type RouterOptions = NonNullable<Parameters<ReturnType<typeof useRouter>["push"]>[1]>;

declare module "react-aria-components" {
  interface RouterConfig {
    routerOptions: RouterOptions;
  }
}

// The interface is Vietnamese (CON-02): React Aria formats numbers and dates
// for vi-VN, and the same locale on the server and in the browser keeps
// hydration stable. Links of React Aria (the Link atom, table rows) navigate
// with the Next.js router instead of reloading the page (ADR-0005 section 1).
export function ReactAriaProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  return (
    <I18nProvider locale="vi-VN">
      <RouterProvider navigate={(href, options) => router.push(href, options)}>
        {children}
      </RouterProvider>
    </I18nProvider>
  );
}
