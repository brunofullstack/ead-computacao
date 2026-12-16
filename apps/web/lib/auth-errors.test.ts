import { expect, it } from "vitest";
import { authErrorMessage } from "./auth-errors";

it.each([
  [{ code: "INVALID_EMAIL_OR_PASSWORD", status: 401 }, /incorretos/],
  [{ code: "token_expired" }, /expirou/],
  [{ code: "INVALID_SIGN_UP", message: "Informe seu nome." }, /^Informe seu nome\.$/],
  [{ status: 429 }, /Muitas tentativas/],
  [{ code: "SOMETHING_NEW", message: "Raw English text" }, /^Não foi possível/],
])("translates %o", (error, expected) => {
  expect(authErrorMessage(error)).toMatch(expected);
});
