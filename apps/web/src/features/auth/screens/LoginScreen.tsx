"use client";

import { useRouter } from "next/navigation";

import { FormPageTemplate } from "@/components/templates/FormPageTemplate";

import { LoginForm } from "../components/LoginForm";
import { useLogin } from "../hooks";

type LoginScreenProps = {
  // From /login?next=…; followed only inside the user's own area
  next?: string;
};

export function LoginScreen({ next }: LoginScreenProps) {
  const router = useRouter();
  const login = useLogin({ next, onSignedIn: (path) => router.replace(path) });

  return (
    <FormPageTemplate
      title="Đăng nhập"
      description="Dùng email và mật khẩu thư viện đã cấp cho bạn"
    >
      <LoginForm
        email={login.email}
        password={login.password}
        formError={login.formError}
        isSubmitting={login.isSubmitting}
        onSubmit={(event) => void login.submit(event)}
      />
    </FormPageTemplate>
  );
}
