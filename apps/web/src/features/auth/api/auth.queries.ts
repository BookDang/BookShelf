import { queryOptions } from "@tanstack/react-query";

import type { AuthApi } from "./auth.api";

// The only place where query keys of the auth module are declared (ADR-0003
// section 3)
export const authKeys = {
  all: ["auth"] as const,
  currentUser: () => [...authKeys.all, "current-user"] as const,
};

export const authQueries = {
  currentUser: (api: AuthApi) =>
    queryOptions({
      queryKey: authKeys.currentUser(),
      queryFn: ({ signal }) => api.getCurrentUser({ signal }),
    }),
};
