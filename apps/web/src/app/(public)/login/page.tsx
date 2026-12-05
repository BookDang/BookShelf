import type { Metadata } from "next";

import { LoginScreen } from "@/features/auth";

export const metadata: Metadata = { title: "Đăng nhập" };

type LoginPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

// FR-01-01. ?next= is where proxy.ts or serverHttp sent the user from
export default async function LoginPage({ searchParams }: LoginPageProps) {
  const { next } = await searchParams;
  return <LoginScreen next={typeof next === "string" ? next : undefined} />;
}
