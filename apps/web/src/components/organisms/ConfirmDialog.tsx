"use client";

import type { ReactNode } from "react";
import { Dialog, Heading, Modal, ModalOverlay } from "react-aria-components";

import { Button } from "@/components/atoms/Button";

import styles from "./ConfirmDialog.module.css";

type ConfirmDialogProps = {
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  title: string;
  // What will happen, in the user's words
  children: ReactNode;
  confirmLabel: string;
  cancelLabel?: string;
  // danger: the action cannot be undone (GEN-10)
  tone?: "danger" | "primary";
  // The caller runs the action and closes the dialog when it succeeds
  onConfirm: () => void;
  isPending?: boolean;
  // The error of the last attempt, from presentError
  errorMessage?: string;
};

// Asks before an action that cannot be undone (GEN-10). React Aria keeps the
// focus inside while it is open and returns it to the trigger afterwards.
// The focus starts on "cancel", so a stray Enter does not confirm; Escape
// closes it unless the action is running.
export function ConfirmDialog({
  isOpen,
  onOpenChange,
  title,
  children,
  confirmLabel,
  cancelLabel = "Hủy",
  tone = "danger",
  onConfirm,
  isPending = false,
  errorMessage,
}: ConfirmDialogProps) {
  return (
    <ModalOverlay
      isOpen={isOpen}
      onOpenChange={onOpenChange}
      isKeyboardDismissDisabled={isPending}
      className={styles.overlay}
    >
      <Modal className={styles.modal}>
        <Dialog role="alertdialog" className={styles.dialog}>
          <Heading slot="title" className={styles.title}>
            {title}
          </Heading>
          <div className={styles.body}>{children}</div>
          {errorMessage && (
            <p role="alert" className={styles.error}>
              {errorMessage}
            </p>
          )}
          <div className={styles.actions}>
            <Button variant="secondary" slot="close" autoFocus isDisabled={isPending}>
              {cancelLabel}
            </Button>
            <Button variant={tone} onPress={onConfirm} isPending={isPending}>
              {confirmLabel}
            </Button>
          </div>
        </Dialog>
      </Modal>
    </ModalOverlay>
  );
}
