import type { ReactNode } from "react";

import { classNames } from "@/lib/class-names";

import styles from "./Heading.module.css";

export type HeadingLevel = 1 | 2 | 3 | 4;

type HeadingProps = {
  // The level follows the outline of the page; the size can differ from it
  level: HeadingLevel;
  size?: "sm" | "md" | "lg" | "xl";
  id?: string;
  children: ReactNode;
};

const DEFAULT_SIZE = { 1: "xl", 2: "lg", 3: "md", 4: "sm" } as const;

export function Heading({ level, size = DEFAULT_SIZE[level], id, children }: HeadingProps) {
  const Tag = `h${level}` as const;
  return (
    <Tag id={id} className={classNames(styles.heading, styles[size])}>
      {children}
    </Tag>
  );
}
