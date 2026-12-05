"use client";

import { usePathname } from "next/navigation";

import { StaffSidebar } from "@/components/organisms/StaffSidebar";

// Menu of the staff area; grows as the modules of later sprints arrive
const STAFF_NAV = [{ href: "/staff", label: "Trang chủ" }];

// The layout stays mounted while moving between staff pages, so the current
// path is read in the browser rather than passed down from the server
export function StaffNavigation() {
  return <StaffSidebar items={STAFF_NAV} currentPath={usePathname()} />;
}
