"use client";

import type { FormEvent, Ref } from "react";

import { Button } from "@/components/atoms/Button";
import { FormField } from "@/components/molecules/FormField";

import styles from "./LoginForm.module.css";

export type LoginFieldBinding = {
  name: string;
  value: string;
  onChange: (value: string) => void;
  onBlur: () => void;
  inputRef: Ref<HTMLInputElement>;
  errorMessage?: string;
};

type LoginFormProps = {
  email: LoginFieldBinding;
  password: LoginFieldBinding;
  // A sentence about the whole form, e.g. a wrong email or password
  formError?: string;
  isSubmitting: boolean;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
};

// The sign-in form, display only: values, errors and actions come in props
export function LoginForm({ email, password, formError, isSubmitting, onSubmit }: LoginFormProps) {
  return (
    <form noValidate onSubmit={onSubmit} className={styles.form}>
      {formError && (
        <p role="alert" className={styles.alert}>
          {formError}
        </p>
      )}
      <FormField {...email} label="Email" type="email" autoComplete="username" isRequired />
      <FormField
        {...password}
        label="Mật khẩu"
        type="password"
        autoComplete="current-password"
        isRequired
      />
      <Button type="submit" isPending={isSubmitting}>
        Đăng nhập
      </Button>
    </form>
  );
}
