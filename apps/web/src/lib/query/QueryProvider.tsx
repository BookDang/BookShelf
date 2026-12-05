"use client";

import { QueryClientProvider } from "@tanstack/react-query";
import { type ReactNode, useState } from "react";

import { buildSignInPath } from "@/lib/api/sign-in-redirect";

import { createBrowserQueryClient } from "./query-client";

type QueryProviderProps = {
  children: ReactNode;
};

// One QueryClient for the whole browser tab (ADR-0003 section 3.1). useState
// keeps it across renders; it is never created at module level, so the server
// render never shares it between users.
export function QueryProvider({ children }: QueryProviderProps) {
  const [queryClient] = useState(() =>
    createBrowserQueryClient({
      // A full page load: nothing of the previous session stays in memory
      onSessionExpired: () => {
        const { pathname, search, hash } = window.location;
        window.location.assign(buildSignInPath(pathname + search + hash));
      },
    }),
  );
  return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
}
