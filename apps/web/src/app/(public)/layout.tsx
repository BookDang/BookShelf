import type { ReactNode } from "react";

import { AppHeader } from "@/components/organisms/AppHeader";
import { MemberLayout } from "@/components/templates/MemberLayout";

// Pages open without signing in: sign in, activate an account, reset a
// password (overview section 6.1). Any device, so the member frame is used.
export default function PublicLayout({ children }: { children: ReactNode }) {
  return <MemberLayout header={<AppHeader homeHref="/login" />}>{children}</MemberLayout>;
}
