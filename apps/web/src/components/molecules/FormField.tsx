"use client";

import type { Ref } from "react";
import { TextField, type TextFieldProps } from "react-aria-components";

import { FieldDescription } from "@/components/atoms/FieldDescription";
import { FieldError } from "@/components/atoms/FieldError";
import { Input } from "@/components/atoms/Input";
import { Label } from "@/components/atoms/Label";

import styles from "./FormField.module.css";

type FormFieldProps = Omit<
  TextFieldProps,
  "className" | "style" | "children" | "isInvalid" | "validationBehavior" | "validate"
> & {
  label: string;
  description?: string;
  // Shown under the field and read with it; the field is invalid while set
  errorMessage?: string;
  placeholder?: string;
  // The <input> itself, so a form library can focus the first invalid field
  inputRef?: Ref<HTMLInputElement>;
};

// Label, text input, hint and error as one unit (NFR-07-03). It takes plain
// values and callbacks, so it does not depend on the form library: with React
// Hook Form, wrap it in a Controller (ADR-0005 section 3).
export function FormField({
  label,
  description,
  errorMessage,
  placeholder,
  inputRef,
  isRequired = false,
  ...props
}: FormFieldProps) {
  return (
    <TextField
      {...props}
      isRequired={isRequired}
      isInvalid={Boolean(errorMessage)}
      validationBehavior="aria"
      className={styles.field}
    >
      <Label isRequired={isRequired}>{label}</Label>
      <Input ref={inputRef} placeholder={placeholder} />
      {description && <FieldDescription>{description}</FieldDescription>}
      <FieldError>{errorMessage}</FieldError>
    </TextField>
  );
}
