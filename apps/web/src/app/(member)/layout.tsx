import { redirect } from "next/navigation";
import type { ReactNode } from "react";

import { MemberLayout } from "@/components/templates/MemberLayout";
import { authQueries, createAuthApi, SignedInHeader } from "@/features/auth";
import { serverHttp } from "@/lib/api/http.server";
import { isStaffRole, MEMBER_HOME_PATH, STAFF_HOME_PATH } from "@/lib/auth/areas";
import { createServerQueryClient } from "@/lib/query/query-client";

// Frame of the member area, from 360 px wide (NFR-07-04). Asks the API who is
// signed in: a lost session is sent to /login by serverHttp, and staff are
// sent to their own area (overview section 6.6).
export default async function MemberAreaLayout({ children }: { children: ReactNode }) {
  const user = await createServerQueryClient().fetchQuery(
    authQueries.currentUser(createAuthApi(serverHttp)),
  );
  if (isStaffRole(user.role)) redirect(STAFF_HOME_PATH);

  return (
    <MemberLayout header={<SignedInHeader user={user} homeHref={MEMBER_HOME_PATH} />}>
      {children}
    </MemberLayout>
  );
}
