"use client";

import { useState } from "react";
import { SearchField } from "react-aria-components";

import { FieldDescription } from "@/components/atoms/FieldDescription";
import { FieldError } from "@/components/atoms/FieldError";
import { Input } from "@/components/atoms/Input";
import { Label } from "@/components/atoms/Label";
import { Spinner } from "@/components/atoms/Spinner";

import styles from "./ScanInput.module.css";

type ScanInputProps = {
  label: string;
  // Called with the trimmed code when Enter is pressed; blank input is ignored
  onScan: (code: string) => void;
  description?: string;
  errorMessage?: string;
  placeholder?: string;
  // A check of the previous code is running; the field stays usable
  isPending?: boolean;
  autoFocus?: boolean;
};

// The code field of the loan counter. A barcode scanner types the code and
// presses Enter (CON-04), so Enter hands the code over and empties the field,
// and the cursor stays in it for the next scan. Escape clears the field.
// The field is never disabled while a check runs, so focus is never lost.
export function ScanInput({
  label,
  onScan,
  description,
  errorMessage,
  placeholder,
  isPending = false,
  autoFocus = true,
}: ScanInputProps) {
  const [value, setValue] = useState("");

  function submit(raw: string) {
    const code = raw.trim();
    if (code === "") return;
    onScan(code);
    setValue("");
  }

  return (
    <SearchField
      value={value}
      onChange={setValue}
      onSubmit={submit}
      isInvalid={Boolean(errorMessage)}
      validationBehavior="aria"
      autoFocus={autoFocus}
      className={styles.field}
    >
      <Label>{label}</Label>
      <div className={styles.row}>
        <Input placeholder={placeholder} autoComplete="off" spellCheck={false} />
        {isPending && <Spinner size="sm" label="Đang kiểm tra mã" />}
      </div>
      {description && <FieldDescription>{description}</FieldDescription>}
      <FieldError>{errorMessage}</FieldError>
    </SearchField>
  );
}
