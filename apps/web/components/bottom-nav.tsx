"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const icons = {
  home: "M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z",
  grid: "M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z",
  play: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zm-2 5.5 6 3.5-6 3.5z",
  book: "M4 5a2 2 0 0 1 2-2h13v15H6a2 2 0 0 0-2 2zM4 20a2 2 0 0 0 2 1h13",
  user: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zm-7 9a7 7 0 0 1 14 0",
};

type Item = { href: string; label: string; icon: keyof typeof icons };

const common: Item[] = [
  { href: "/", label: "Início", icon: "home" },
  { href: "/grade", label: "Grade", icon: "grid" },
];
const student: Item[] = [
  { href: "/continuar", label: "Continuar", icon: "play" },
  { href: "/conta", label: "Conta", icon: "user" },
];
const visitor: Item[] = [
  { href: "/recursos", label: "Recursos", icon: "book" },
  { href: "/entrar", label: "Entrar", icon: "user" },
];

/** The main destinations within thumb's reach, on small screens only. */
export function BottomNav({ signedIn }: { signedIn: boolean }) {
  const pathname = usePathname();
  const items = [...common, ...(signedIn ? student : visitor)];
  return (
    <nav
      aria-label="Atalhos"
      className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-canvas pb-[env(safe-area-inset-bottom)] md:hidden"
    >
      <ul className="grid grid-cols-4">
        {items.map(({ href, label, icon }) => {
          const current =
            pathname === href
              ? "page"
              : href !== "/" && pathname.startsWith(`${href}/`)
                ? "true"
                : undefined;
          return (
            <li key={href}>
              <Link
                href={href}
                aria-current={current}
                className="flex min-h-14 flex-col items-center justify-center gap-0.5 text-xs text-muted aria-[current]:font-semibold aria-[current]:text-brand"
              >
                <svg
                  aria-hidden
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="size-6"
                >
                  <path d={icons[icon]} />
                </svg>
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
