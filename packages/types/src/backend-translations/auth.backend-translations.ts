export type BackendAuthLocale = "en-US" | "pt-BR";

export type AuthBackendMessageKey =
  | "AUTH_LOGIN_USER_NOT_FOUND"
  | "AUTH_LOGIN_INVALID_PASSWORD"
  | "AUTH_LOGIN_ACCOUNT_DISABLED"
  | "AUTH_PASSWORD_CURRENT_INVALID";

export const AUTH_BACKEND_MESSAGES: Record<
  AuthBackendMessageKey,
  Record<BackendAuthLocale, string>
> = {
  AUTH_LOGIN_USER_NOT_FOUND: {
    "en-US": "No account found with this email.",
    "pt-BR": "Nenhuma conta encontrada com este e-mail.",
  },
  AUTH_LOGIN_INVALID_PASSWORD: {
    "en-US": "Incorrect password.",
    "pt-BR": "Senha incorreta.",
  },
  AUTH_LOGIN_ACCOUNT_DISABLED: {
    "en-US": "This account is deactivated. Contact the administrator.",
    "pt-BR": "Esta conta está desativada. Fale com o administrador.",
  },
  AUTH_PASSWORD_CURRENT_INVALID: {
    "en-US": "The current password is incorrect.",
    "pt-BR": "A senha atual está incorreta.",
  },
};

export function normalizeBackendAuthLocale(
  input?: string | null,
): BackendAuthLocale {
  return input === "pt-BR" ? "pt-BR" : "en-US";
}

export function getAuthBackendMessage(
  key: AuthBackendMessageKey,
  locale: BackendAuthLocale,
): string {
  return AUTH_BACKEND_MESSAGES[key][locale];
}
