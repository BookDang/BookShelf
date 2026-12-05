import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { fn } from "storybook/test";

import { CLIENT_ERROR_CODE, ERROR_CODE } from "@bookshelf/shared";

import { ApiError } from "@/lib/api";

import { ErrorState } from "./ErrorState";

function httpError(status: number, code: string, message: string, path = "/api/loans"): ApiError {
  return new ApiError({ kind: "http", status, code, message, path });
}

const meta = {
  title: "Organisms/ErrorState",
  component: ErrorState,
  args: {
    error: new ApiError({
      kind: "network",
      code: CLIENT_ERROR_CODE.NETWORK_ERROR,
      message: "fetch failed",
    }),
    onRetry: fn(),
    onReload: fn(),
    onSignIn: fn(),
  },
} satisfies Meta<typeof ErrorState>;

export default meta;
type Story = StoryObj<typeof meta>;

export const NetworkError: Story = {};

export const ServerError: Story = {
  args: { error: httpError(500, ERROR_CODE.INTERNAL_ERROR, "Đã xảy ra lỗi, vui lòng thử lại sau") },
};

export const VersionConflict: Story = {
  args: { error: httpError(409, ERROR_CODE.VERSION_CONFLICT, "Dữ liệu đã thay đổi") },
};

export const SessionExpired: Story = {
  args: { error: httpError(401, ERROR_CODE.UNAUTHENTICATED, "Phiên đăng nhập đã hết hạn") },
};

export const Forbidden: Story = {
  args: { error: httpError(403, ERROR_CODE.FORBIDDEN, "Bạn không có quyền xem phiếu mượn này") },
};

export const NotFound: Story = {
  args: { error: httpError(404, ERROR_CODE.NOT_FOUND, "Không tìm thấy phiếu mượn") },
};

export const UnknownError: Story = { args: { error: new TypeError("x is undefined") } };

export const WithoutRetryHandler: Story = { args: { onRetry: undefined } };

export const LongContent: Story = {
  args: {
    error: httpError(
      422,
      "LOAN_LIMIT_REACHED",
      "Độc giả đã mượn đủ số sách tối đa theo quy định của thư viện; cần trả bớt sách đang mượn hoặc chờ thủ thư điều chỉnh hạn mức trước khi mượn thêm",
    ),
  },
};
