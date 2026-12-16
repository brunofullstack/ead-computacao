import "server-only";
import {
  PASSWORD_MAX_LENGTH,
  PASSWORD_MIN_LENGTH,
  requiredConsents,
  signUpSchema,
} from "@ead/core";
import { recordConsents } from "@ead/db";
import * as schema from "@ead/db/schema";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { APIError, createAuthMiddleware } from "better-auth/api";
import { getDb } from "./db";
import { getEnv } from "./env";
import { sendMail } from "./mail";

const SIGN_UP_PATH = "/sign-up/email";

export function enabledProviders() {
  const env = getEnv();
  return {
    google: Boolean(env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET),
    github: Boolean(env.GITHUB_CLIENT_ID && env.GITHUB_CLIENT_SECRET),
  };
}

// OAuth is only used to identify the user, so provider tokens are not kept.
const withoutTokens = {
  accessToken: null,
  refreshToken: null,
  idToken: null,
  accessTokenExpiresAt: null,
  refreshTokenExpiresAt: null,
};

function createAuth() {
  const env = getEnv();
  const providers = enabledProviders();

  return betterAuth({
    baseURL: env.BETTER_AUTH_URL,
    secret: env.BETTER_AUTH_SECRET,
    telemetry: { enabled: false },
    database: drizzleAdapter(getDb(), { provider: "pg", schema }),

    emailAndPassword: {
      enabled: true,
      requireEmailVerification: true,
      minPasswordLength: PASSWORD_MIN_LENGTH,
      maxPasswordLength: PASSWORD_MAX_LENGTH,
      revokeSessionsOnPasswordReset: true,
      sendResetPassword: ({ user, url }) =>
        sendMail(user.email, "Redefinir senha", [
          `Olá, ${user.name}!`,
          `Para criar uma nova senha, acesse: ${url}`,
          "Se você não pediu isso, ignore este e-mail.",
        ]),
      // The sign-up response is the same for existing accounts; only the owner is told.
      onExistingUserSignUp: ({ user }) =>
        sendMail(user.email, "Você já tem uma conta", [
          `Olá, ${user.name}!`,
          `Alguém tentou criar uma conta com este e-mail, que já está cadastrado. Para entrar, acesse: ${env.BETTER_AUTH_URL}/entrar`,
          "Se não foi você, ignore este e-mail.",
        ]),
    },
    emailVerification: {
      sendOnSignUp: true,
      sendOnSignIn: true,
      sendVerificationEmail: ({ user, url }) => {
        const link = new URL(url);
        link.searchParams.set("callbackURL", "/entrar?verificado=1");
        return sendMail(user.email, "Confirme seu e-mail", [
          `Olá, ${user.name}!`,
          `Para confirmar seu e-mail, acesse: ${link}`,
          "Se você não criou esta conta, ignore este e-mail.",
        ]);
      },
    },
    socialProviders: {
      ...(providers.google && {
        google: { clientId: env.GOOGLE_CLIENT_ID!, clientSecret: env.GOOGLE_CLIENT_SECRET! },
      }),
      ...(providers.github && {
        github: { clientId: env.GITHUB_CLIENT_ID!, clientSecret: env.GITHUB_CLIENT_SECRET! },
      }),
    },
    user: {
      deleteUser: {
        enabled: true,
        sendDeleteAccountVerification: ({ user, url }) =>
          sendMail(user.email, "Confirme a exclusão da conta", [
            `Olá, ${user.name}!`,
            `Para excluir sua conta e todos os seus dados, acesse: ${url}`,
            "Essa ação não pode ser desfeita. Abra o link no navegador em que você está conectado.",
            "Se você não pediu isso, ignore este e-mail e troque sua senha.",
          ]),
      },
    },

    hooks: {
      before: createAuthMiddleware(async (ctx) => {
        if (ctx.path !== SIGN_UP_PATH) return;
        const result = signUpSchema.safeParse(ctx.body);
        if (!result.success) {
          throw new APIError("BAD_REQUEST", {
            code: "INVALID_SIGN_UP",
            message: result.error.issues[0]?.message,
          });
        }
      }),
    },
    databaseHooks: {
      user: {
        create: {
          before: async (user) => ({ data: { ...user, image: null } }),
          // OAuth users have not accepted anything yet: requireUser() sends them to /aceite.
          after: async (user, ctx) => {
            if (ctx?.path === SIGN_UP_PATH) {
              await recordConsents(getDb(), user.id, requiredConsents());
            }
          },
        },
      },
      account: {
        create: { before: async (account) => ({ data: { ...account, ...withoutTokens } }) },
        update: { before: async (account) => ({ data: { ...account, ...withoutTokens } }) },
      },
    },
  });
}

let auth: ReturnType<typeof createAuth> | undefined;

export function getAuth() {
  return (auth ??= createAuth());
}
