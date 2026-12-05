import { CLIENT_ERROR_CODE, ERROR_CODE } from "@bookshelf/shared";

// Sentences the web chooses for a code, before the API's own `detail`
// (api-conventions.md section 11.5). Codes the web creates must be here: their
// `message` is English for logs and is never shown. Vietnamese only (CON-02).
export const ERROR_MESSAGES: Readonly<Record<string, string>> = {
  [CLIENT_ERROR_CODE.NETWORK_ERROR]:
    "Không kết nối được tới máy chủ. Vui lòng kiểm tra kết nối mạng rồi thử lại.",
  [CLIENT_ERROR_CODE.TIMEOUT]: "Máy chủ phản hồi quá lâu. Vui lòng thử lại.",
  [CLIENT_ERROR_CODE.UNEXPECTED_RESPONSE]: "Máy chủ trả về dữ liệu không đúng. Vui lòng thử lại.",
  [ERROR_CODE.VERSION_CONFLICT]:
    "Dữ liệu vừa được người khác thay đổi. Vui lòng tải lại để xem bản mới nhất.",
  [ERROR_CODE.UNAUTHENTICATED]: "Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.",
};

// Used when nothing better is known, e.g. a programming error in the web
export const GENERIC_ERROR_MESSAGE = "Đã xảy ra lỗi. Vui lòng thử lại.";
