"use client";

import "@/styles/globals.css";

import { GENERIC_ERROR_MESSAGE } from "@/lib/errors/error-messages";

type GlobalErrorProps = {
  error: Error & { digest?: string };
  reset: () => void;
};

// The root layout itself failed, so this page brings its own <html> and keeps
// to plain HTML (NFR-03-04)
export default function GlobalError({ reset }: GlobalErrorProps) {
  return (
    <html lang="vi">
      <body>
        <main
          id="main-content"
          style={{ padding: "var(--space-12) var(--space-4)", textAlign: "center" }}
        >
          <h1>Đã xảy ra lỗi</h1>
          <p>{GENERIC_ERROR_MESSAGE}</p>
          <button type="button" onClick={reset}>
            Thử lại
          </button>
        </main>
      </body>
    </html>
  );
}
