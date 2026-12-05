import type { ReactNode } from "react";

import { Link } from "@/components/atoms/Link";
import { MemberLayout } from "@/components/templates/MemberLayout";
import { StaffLayout } from "@/components/templates/StaffLayout";
import { StatusPageTemplate } from "@/components/templates/StatusPageTemplate";
import { authQueries, createAuthApi, SignedInHeader } from "@/features/auth";
import { serverHttp } from "@/lib/api/http.server";
import { isStaffRole, MEMBER_HOME_PATH, STAFF_HOME_PATH } from "@/lib/auth/areas";
import { createServerQueryClient } from "@/lib/query/query-client";

import { StaffNavigation } from "./staff-navigation";

// Frame of the staff area, from 1280 px wide (NFR-07-04). A member who opens
// a staff page sees that it is not for them (overview section 6.6); the API
// still checks every call on its own (principle P1).
export default async function StaffAreaLayout({ children }: { children: ReactNode }) {
  const user = await createServerQueryClient().fetchQuery(
    authQueries.currentUser(createAuthApi(serverHttp)),
  );

  if (!isStaffRole(user.role)) {
    return (
      <MemberLayout header={<SignedInHeader user={user} homeHref={MEMBER_HOME_PATH} />}>
        <StatusPageTemplate
          title="Không có quyền truy cập"
          message="Trang này chỉ dành cho nhân viên thư viện."
          action={
            <Link href={MEMBER_HOME_PATH} variant="standalone">
              Về trang chủ
            </Link>
          }
        />
      </MemberLayout>
    );
  }

  return (
    <StaffLayout
      header={<SignedInHeader user={user} homeHref={STAFF_HOME_PATH} />}
      sidebar={<StaffNavigation />}
    >
      {children}
    </StaffLayout>
  );
}
