"use client";

import { authClient } from "@/lib/auth-client";
import { Button, StatusMessage } from "./form";
import { useAuthRequest } from "./use-auth-request";

const labels = { google: "Google", github: "GitHub" };
type Provider = keyof typeof labels;

export function SocialSignIn({ providers }: { providers: Record<Provider, boolean> }) {
  const { pending, status, run } = useAuthRequest();
  const enabled = (Object.keys(labels) as Provider[]).filter((p) => providers[p]);
  if (enabled.length === 0) return null;

  return (
    <div className="mt-6 space-y-3 border-t border-slate-200 pt-6">
      {enabled.map((provider) => (
        <Button
          key={provider}
          type="button"
          variant="secondary"
          className="w-full"
          pending={pending}
          onClick={() =>
            run(
              () =>
                authClient.signIn.social({
                  provider,
                  callbackURL: "/conta",
                  errorCallbackURL: "/entrar",
                }),
              () => {},
            )
          }
        >
          Continuar com {labels[provider]}
        </Button>
      ))}
      <StatusMessage status={status} />
    </div>
  );
}
