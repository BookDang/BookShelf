import { Link } from "@/components/atoms/Link";
import { StatusPageTemplate } from "@/components/templates/StatusPageTemplate";

// NFR-03-04: a Vietnamese page for an address that does not exist
export default function NotFound() {
  return (
    <main id="main-content">
      <StatusPageTemplate
        title="Không tìm thấy trang"
        message="Đường dẫn không đúng hoặc trang đã bị xóa."
        action={
          <Link href="/" variant="standalone">
            Về trang chủ
          </Link>
        }
      />
    </main>
  );
}
