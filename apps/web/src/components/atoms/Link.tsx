"use client";

import { Link as AriaLink, type LinkProps as AriaLinkProps } from "react-aria-components";

import { classNames } from "@/lib/class-names";

import styles from "./Link.module.css";

type LinkProps = Omit<AriaLinkProps, "className" | "style" | "href"> & {
  href: string;
  // inline: underlined, inside text; standalone: a link on its own (menus, headers)
  variant?: "inline" | "standalone";
};

// Navigates with the Next.js router through ReactAriaProvider, so moving
// between pages keeps the app state (ADR-0005 section 1)
export function Link({ variant = "inline", ...props }: LinkProps) {
  return <AriaLink {...props} className={classNames(styles.link, styles[variant])} />;
}
