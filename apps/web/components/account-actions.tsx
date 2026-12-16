"use client";

import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";
import { Button, StatusMessage } from "./form";
import { useAuthRequest } from "./use-auth-request";

export function SignOut() {
  const router = useRouter();
  const { pending, status, run } = useAuthRequest();
  return (
    <div>
      <Button
        type="button"
        variant="secondary"
        pending={pending}
        onClick={() =>
          run(
            () => authClient.signOut(),
            () => {
              router.push("/");
              router.refresh();
            },
          )
        }
      >
        Sair
      </Button>
      <StatusMessage status={status} />
    </div>
  );
}

export function DeleteAccount() {
  const { pending, status, run } = useAuthRequest();
  return (
    <div>
      <Button
        type="button"
        variant="danger"
        pending={pending}
        onClick={() =>
          run(
            () => authClient.deleteUser({ callbackURL: "/?conta=excluida" }),
            () =>
              "Enviamos um link ao seu e-mail. A conta só será excluída depois que você abri-lo.",
          )
        }
      >
        Excluir minha conta
      </Button>
      <StatusMessage status={status} />
    </div>
  );
}
