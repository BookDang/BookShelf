"use client";

import { Button } from "@/components/atoms/Button";
import { StatusPageTemplate } from "@/components/templates/StatusPageTemplate";
import { GENERIC_ERROR_MESSAGE } from "@/lib/errors/error-messages";
import { presentError } from "@/lib/errors/present-error";

type ErrorPageProps = {
  error: Error & { digest?: string };
  reset: () => void;
};

// NFR-03-04: a page failed to render. The sentence comes from presentError, so
// no technical detail is shown (NFR-07-03); errors thrown on the server reach
// the browser without their message anyway.
export default function ErrorPage({ error, reset }: ErrorPageProps) {
  const presentation = presentError(error);
  const message = presentation.kind === "silent" ? GENERIC_ERROR_MESSAGE : presentation.message;

  return (
    <main id="main-content">
      <StatusPageTemplate
        title="Đã xảy ra lỗi"
        message={message}
        action={<Button onPress={reset}>Thử lại</Button>}
      />
    </main>
  );
}
