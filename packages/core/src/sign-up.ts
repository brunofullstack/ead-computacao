import { z } from "zod";

export const PASSWORD_MIN_LENGTH = 10;
export const PASSWORD_MAX_LENGTH = 128;

/** Consent fields that must come with every e-mail sign-up. */
export const signUpConsentSchema = z.object({
  acceptTerms: z.literal(true, "Aceite os termos e a política de privacidade."),
  isAdult: z.literal(true, "Confirme que você tem 18 anos ou mais."),
});

export const passwordSchema = z
  .string()
  .min(PASSWORD_MIN_LENGTH, `Use pelo menos ${PASSWORD_MIN_LENGTH} caracteres.`)
  .max(PASSWORD_MAX_LENGTH, `Use no máximo ${PASSWORD_MAX_LENGTH} caracteres.`);

export const signUpSchema = signUpConsentSchema.extend({
  name: z.string().trim().min(1, "Informe seu nome.").max(100, "Use no máximo 100 caracteres."),
  email: z.email("Informe um e-mail válido."),
  password: passwordSchema,
});
