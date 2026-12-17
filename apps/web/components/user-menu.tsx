"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { authClient } from "@/lib/auth-client";
import { StatusMessage } from "./form";
import { useAuthRequest } from "./use-auth-request";

interface Props {
  name: string;
  admin: boolean;
}

export function initials(name: string) {
  const words = name.trim().split(/\s+/).filter(Boolean);
  const letters = words.length > 1 ? [words[0]!, words.at(-1)!] : words.slice(0, 1);
  return letters.map((word) => [...word][0]!.toLocaleUpperCase("pt-BR")).join("") || "?";
}

const item =
  "flex min-h-11 w-full items-center rounded px-3 text-left hover:bg-surface aria-[current]:font-semibold";

/** The signed-in user's links in the header, behind a button with their name. */
export function UserMenu({ name, admin }: Props) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const [shownFor, setShownFor] = useState(pathname);
  const router = useRouter();
  const { pending, status, run } = useAuthRequest();
  const container = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const menuId = useId();
  const firstName = name.trim().split(/\s+/)[0] || "Conta";

  // Following a link closes the menu.
  if (shownFor !== pathname) {
    setShownFor(pathname);
    setOpen(false);
  }

  useEffect(() => {
    if (!open) return;
    const onPointer = (event: PointerEvent) => {
      if (!container.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setOpen(false);
      button.current?.focus();
    };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const current = (href: string) => (pathname === href ? "page" : undefined);

  return (
    <div
      ref={container}
      className="relative"
      // Leaving the menu with Tab closes it, so it never covers the page.
      onBlur={(event) => {
        if (!container.current?.contains(event.relatedTarget as Node | null)) setOpen(false);
      }}
    >
      <button
        ref={button}
        type="button"
        aria-expanded={open}
        aria-controls={menuId}
        onClick={() => setOpen(!open)}
        className="flex min-h-11 items-center gap-2 rounded-md px-1 hover:bg-surface"
      >
        <span
          aria-hidden
          className="grid size-8 place-items-center rounded-full bg-brand text-sm font-semibold text-on-brand"
        >
          {initials(name)}
        </span>
        <span className="sr-only">Menu da conta de </span>
        <span className="max-w-32 truncate max-sm:sr-only">{firstName}</span>
        <svg aria-hidden viewBox="0 0 20 20" fill="currentColor" className="size-4 text-muted">
          <path d="M5.3 7.3a1 1 0 0 1 1.4 0L10 10.6l3.3-3.3a1 1 0 1 1 1.4 1.4l-4 4a1 1 0 0 1-1.4 0l-4-4a1 1 0 0 1 0-1.4z" />
        </svg>
      </button>
      <div
        id={menuId}
        hidden={!open}
        className="absolute right-0 z-30 mt-1 w-60 rounded-md border border-line bg-canvas p-1 shadow-lg"
      >
        <p className="truncate px-3 py-2 text-sm text-muted">{name}</p>
        <ul>
          <li>
            <Link href="/conta" aria-current={current("/conta")} className={item}>
              Minha conta
            </Link>
          </li>
          {admin && (
            <li>
              <Link href="/admin" aria-current={current("/admin")} className={item}>
                Painel administrativo
              </Link>
            </li>
          )}
          <li className="mt-1 border-t border-line pt-1">
            <button
              type="button"
              aria-disabled={pending || undefined}
              className={item}
              onClick={() =>
                !pending &&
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
            </button>
          </li>
        </ul>
        <StatusMessage status={status} />
      </div>
    </div>
  );
}
