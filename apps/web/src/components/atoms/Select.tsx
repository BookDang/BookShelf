"use client";

import {
  Button as AriaButton,
  type Key,
  ListBox,
  ListBoxItem,
  Popover,
  Select as AriaSelect,
  SelectValue,
} from "react-aria-components";

import { FieldDescription } from "./FieldDescription";
import { FieldError } from "./FieldError";
import { Label } from "./Label";
import styles from "./Select.module.css";

export type SelectOption = {
  id: string;
  label: string;
};

type SelectProps = {
  label: string;
  options: readonly SelectOption[];
  value?: string | null;
  defaultValue?: string | null;
  onChange?: (value: string | null) => void;
  placeholder?: string;
  description?: string;
  errorMessage?: string;
  name?: string;
  isRequired?: boolean;
  isDisabled?: boolean;
};

// A choice from a short list. React Aria gives the keyboard behaviour: Enter,
// Space or the arrow keys open the list, the arrows move, typing jumps to a
// matching option, Escape closes (ADR-0005 section 1).
export function Select({
  label,
  options,
  value,
  defaultValue,
  onChange,
  placeholder = "Chọn",
  description,
  errorMessage,
  name,
  isRequired = false,
  isDisabled = false,
}: SelectProps) {
  return (
    <AriaSelect
      className={styles.field}
      value={value}
      defaultValue={defaultValue}
      onChange={(key: Key | null) => onChange?.(key === null ? null : String(key))}
      placeholder={placeholder}
      name={name}
      isRequired={isRequired}
      isDisabled={isDisabled}
      isInvalid={Boolean(errorMessage)}
      validationBehavior="aria"
    >
      <Label isRequired={isRequired}>{label}</Label>
      <AriaButton className={styles.trigger}>
        <SelectValue className={styles.value} />
        <span aria-hidden="true" className={styles.chevron}>
          ▾
        </span>
      </AriaButton>
      {description && <FieldDescription>{description}</FieldDescription>}
      <FieldError>{errorMessage}</FieldError>
      <Popover className={styles.popover}>
        <ListBox className={styles.list} items={options}>
          {(option) => (
            <ListBoxItem id={option.id} className={styles.option} textValue={option.label}>
              {option.label}
            </ListBoxItem>
          )}
        </ListBox>
      </Popover>
    </AriaSelect>
  );
}
