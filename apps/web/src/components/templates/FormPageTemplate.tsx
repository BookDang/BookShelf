import type { ReactNode } from "react";

import { Heading } from "@/components/atoms/Heading";

import styles from "./FormPageTemplate.module.css";

type FormPageTemplateProps = {
  title: string;
  description?: string;
  // The form: fields, the general error above them and the buttons
  children: ReactNode;
};

// A page whose content is one form (sign in, new member, new book). The form
// keeps a narrow width so labels and fields stay together.
export function FormPageTemplate({ title, description, children }: FormPageTemplateProps) {
  return (
    <div className={styles.page}>
      <Heading level={1}>{title}</Heading>
      {description && <p className={styles.description}>{description}</p>}
      <div className={styles.form}>{children}</div>
    </div>
  );
}
