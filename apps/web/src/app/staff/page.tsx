import type { Metadata } from "next";

import { EmptyState } from "@/components/organisms/EmptyState";
import { ListPageTemplate } from "@/components/templates/ListPageTemplate";

export const metadata: Metadata = { title: "Trang chủ nhân viên" };

// TODO(Sprint 1+): the staff home; the menu grows with each module
export default function StaffHomePage() {
  return (
    <ListPageTemplate title="Trang chủ" description="Khu vực dành cho thủ thư và quản trị viên">
      <EmptyState
        title="Chưa có chức năng"
        description="Các chức năng quản lý sẽ xuất hiện ở menu bên trái."
      />
    </ListPageTemplate>
  );
}
