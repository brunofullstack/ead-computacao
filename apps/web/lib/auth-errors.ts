const messages: Record<string, string> = {
  INVALID_EMAIL_OR_PASSWORD: "E-mail ou senha incorretos.",
  EMAIL_NOT_VERIFIED:
    "Confirme seu e-mail antes de entrar. Enviamos um novo link para a sua caixa de entrada.",
  INVALID_TOKEN: "Este link é inválido ou expirou. Peça um novo.",
  TOKEN_EXPIRED: "Este link expirou. Entre com sua senha para receber outro.",
  account_not_linked:
    "Já existe uma conta com este e-mail. Entre com sua senha ou confirme o e-mail dela antes.",
  access_denied: "O acesso foi cancelado.",
};

interface AuthError {
  code?: string;
  message?: string;
  status?: number;
}

export function authErrorMessage({ code, message, status }: AuthError) {
  if (status === 429) return "Muitas tentativas. Aguarde um pouco e tente de novo.";
  // Our own sign-up validation already answers in Portuguese.
  if (code === "INVALID_SIGN_UP" && message) return message;
  return (
    messages[code ?? ""] ??
    messages[code?.toUpperCase() ?? ""] ??
    "Não foi possível concluir. Tente novamente."
  );
}
