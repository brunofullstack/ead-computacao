import { requiredConsents, signUpConsentSchema } from "@ead/core";
import { recordConsents } from "@ead/db";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { DeleteAccount, SignOut } from "@/components/account-actions";
import { ConsentFields } from "@/components/consent-fields";
import { Button } from "@/components/form";
import { getDb } from "@/lib/db";
import { hasPendingConsents, requireSession } from "@/lib/session";

export const metadata: Metadata = { title: "Termos e privacidade" };

async function accept(form: FormData) {
  "use server";
  const { user } = await requireSession();
  signUpConsentSchema.parse({ acceptTerms: form.has("acceptTerms"), isAdult: form.has("isAdult") });
  await recordConsents(getDb(), user.id, requiredConsents());
  redirect("/conta");
}

export default async function ConsentPage() {
  const { user } = await requireSession();
  if (!(await hasPendingConsents(user.id))) redirect("/conta");
  return (
    <>
      <h1>Antes de continuar</h1>
      <p>Para usar sua conta, confirme os itens abaixo.</p>
      <form action={accept} className="space-y-4">
        <ConsentFields />
        <Button className="w-full">Aceitar e continuar</Button>
      </form>
      <h2>Não quer aceitar?</h2>
      <p>Você pode sair ou excluir sua conta e todos os seus dados.</p>
      <SignOut />
      <DeleteAccount />
    </>
  );
}
