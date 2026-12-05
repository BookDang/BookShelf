import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useController, type UseControllerReturn, useForm } from "react-hook-form";

import {
  type CurrentUser,
  ERROR_CODE,
  type LoginCommand,
  type LoginRequest,
  loginRequestSchema,
} from "@bookshelf/shared";

import { browserHttp } from "@/lib/api";
import { presentError } from "@/lib/errors/present-error";
import { sharedSchemaResolver } from "@/lib/forms/shared-schema-resolver";

import { type AuthApi, createAuthApi, type LoginErrorCode } from "../api/auth.api";
import { authKeys } from "../api/auth.queries";
import { pathAfterSignIn } from "../model/account.view";

const browserAuthApi = createAuthApi(browserHttp);

// Sentences of the sign-in form for the codes it knows (FR section 4.2): a
// wrong email or password never says which of the two is wrong
const LOGIN_MESSAGES: Record<LoginErrorCode, string> = {
  [ERROR_CODE.INVALID_CREDENTIALS]: "Email hoặc mật khẩu không đúng",
  [ERROR_CODE.TOO_MANY_LOGIN_ATTEMPTS]:
    "Bạn đã đăng nhập sai quá nhiều lần. Vui lòng thử lại sau 15 phút",
};

const FIELDS = ["email", "password"] as const satisfies readonly (keyof LoginRequest)[];

type UseLoginOptions = {
  // Where the user was sent from (/login?next=…)
  next?: string | null;
  // The screen moves to the given path, e.g. with the Next.js router
  onSignedIn: (path: string) => void;
  api?: AuthApi;
};

// State and actions of the sign-in form (FR-01-01). The form checks the
// shared schema before sending; errors of the API go next to their field, the
// rest above the form (ADR-0005 section 3, api-conventions.md section 11.5).
export function useLogin({ next, onSignedIn, api = browserAuthApi }: UseLoginOptions) {
  const queryClient = useQueryClient();
  const form = useForm<LoginRequest, unknown, LoginCommand>({
    resolver: sharedSchemaResolver(loginRequestSchema),
    defaultValues: { email: "", password: "" },
  });

  const login = useMutation({
    mutationFn: (command: LoginCommand) => api.login(command),
    onSuccess: (user: CurrentUser) => {
      queryClient.setQueryData(authKeys.currentUser(), user);
      onSignedIn(pathAfterSignIn(user.role, next));
    },
    onError: (error) => {
      const presentation = presentError(error, { messages: LOGIN_MESSAGES });
      if (presentation.kind !== "message") return;
      for (const field of FIELDS) {
        const message = presentation.fieldErrors[field];
        if (message) form.setError(field, { message }, { shouldFocus: true });
      }
    },
  });

  const email = useController({ control: form.control, name: "email" });
  const password = useController({ control: form.control, name: "password" });
  const presentation = login.error ? presentError(login.error, { messages: LOGIN_MESSAGES }) : null;

  function bind({ field, fieldState }: UseControllerReturn<LoginRequest, (typeof FIELDS)[number]>) {
    return {
      name: field.name,
      value: field.value,
      onChange: field.onChange,
      onBlur: field.onBlur,
      inputRef: field.ref,
      errorMessage: fieldState.error?.message,
    };
  }

  return {
    email: bind(email),
    password: bind(password),
    // The sentence above the form; nothing for a cancelled request
    formError: presentation && presentation.kind !== "silent" ? presentation.message : undefined,
    isSubmitting: login.isPending,
    submit: form.handleSubmit((command) => {
      login.mutate(command);
    }),
  };
}
