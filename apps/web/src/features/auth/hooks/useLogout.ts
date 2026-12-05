import { useMutation, useQueryClient } from "@tanstack/react-query";

import { browserHttp } from "@/lib/api";

import { type AuthApi, createAuthApi } from "../api/auth.api";

const browserAuthApi = createAuthApi(browserHttp);

type UseLogoutOptions = {
  // The screen leaves the signed-in area, e.g. with a full page load
  onSignedOut: () => void;
  api?: AuthApi;
};

// FR-01-02. The cached data of the user is dropped even when the call fails:
// the user asked to leave, and a session the API no longer knows is gone anyway
// (ADR-0003 section 7).
export function useLogout({ onSignedOut, api = browserAuthApi }: UseLogoutOptions) {
  const queryClient = useQueryClient();
  const logout = useMutation({
    mutationFn: () => api.logout(),
    onSettled: () => {
      queryClient.clear();
      onSignedOut();
    },
  });

  return { signOut: () => logout.mutate(), isSigningOut: logout.isPending };
}
