import { Button } from "@/components/atoms/Button";
import { Heading, type HeadingLevel } from "@/components/atoms/Heading";
import { type ErrorAction, presentError } from "@/lib/errors/present-error";

import styles from "./ErrorState.module.css";

type ErrorStateProps = {
  error: unknown;
  // Sentences of the screen for codes it knows better (presentError)
  messages?: Readonly<Partial<Record<string, string>>>;
  onRetry?: () => void;
  onReload?: () => void;
  onSignIn?: () => void;
  headingLevel?: HeadingLevel;
};

const TITLES = {
  forbidden: "Không có quyền truy cập",
  not_found: "Không tìm thấy",
  message: "Không tải được dữ liệu",
} as const;

const ACTION_LABELS: Record<Exclude<ErrorAction, "none">, string> = {
  retry: "Thử lại",
  reload: "Tải lại dữ liệu",
  sign_in: "Đăng nhập lại",
};

// Shown where data would be when loading it failed. The sentence and the
// button come from presentError (api-conventions.md section 11.5), so it never
// shows technical details (NFR-07-03). A button is drawn only when the screen
// passes the matching callback.
export function ErrorState({
  error,
  messages,
  onRetry,
  onReload,
  onSignIn,
  headingLevel = 2,
}: ErrorStateProps) {
  const presentation = presentError(error, { messages });
  if (presentation.kind === "silent") return null;

  const action = presentation.kind === "message" ? presentation.action : "none";
  const handlers = { retry: onRetry, reload: onReload, sign_in: onSignIn, none: undefined };
  const handler = handlers[action];

  return (
    <div role="alert" className={styles.error}>
      <Heading level={headingLevel} size="md">
        {TITLES[presentation.kind]}
      </Heading>
      <p className={styles.message}>{presentation.message}</p>
      {action !== "none" && handler && (
        <Button variant="secondary" onPress={handler}>
          {ACTION_LABELS[action]}
        </Button>
      )}
    </div>
  );
}
