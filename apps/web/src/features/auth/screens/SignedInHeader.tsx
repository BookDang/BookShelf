"use client";

import type { CurrentUser } from "@bookshelf/shared";

import { AppHeader } from "@/components/organisms/AppHeader";

import { useLogout } from "../hooks";
import { toHeaderUser } from "../model/account.view";

type SignedInHeaderProps = {
  user: CurrentUser;
  homeHref: string;
};

// The header of the member and staff areas, with sign-out (FR-01-02). After
// signing out the page is loaded again from the server, so nothing of the
// previous user stays in memory.
export function SignedInHeader({ user, homeHref }: SignedInHeaderProps) {
  const logout = useLogout({
    // A full page load on purpose, not router.push: see the comment above
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination
    onSignedOut: () => window.location.assign("/login"),
  });

  return (
    <AppHeader
      homeHref={homeHref}
      user={toHeaderUser(user)}
      onSignOut={logout.signOut}
      isSigningOut={logout.isSigningOut}
    />
  );
}
