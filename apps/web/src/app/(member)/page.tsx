import { Heading } from "@/components/atoms/Heading";
import { EmptyState } from "@/components/organisms/EmptyState";

// TODO(Sprint 2): the member home with book search (FR-03) and current loans
export default function MemberHomePage() {
  return (
    <>
      <Heading level={1}>Trang chủ</Heading>
      <EmptyState
        title="Chưa có nội dung"
        description="Tra cứu sách và sách đang mượn sẽ hiện ở đây."
      />
    </>
  );
}
