import Link from "next/link";
import { isAdmin } from "@/lib/session";
import { site } from "@/lib/site";
import { NavLink } from "./nav-link";
import { ThemeToggle } from "./theme-toggle";
import { UserMenu } from "./user-menu";

const links = [
  ["/grade", "Grade"],
  ["/mapa", "Mapa"],
  ["/especializacoes", "Especializações"],
  ["/recursos", "Recursos"],
  ["/apoie", "Apoie"],
] as const;

interface Props {
  user: { name: string; email: string; emailVerified: boolean } | null;
}

export function SiteHeader({ user }: Props) {
  return (
    <header className="border-b border-line">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-x-5 px-4 py-2">
        <Link
          href="/"
          className="mr-auto flex min-h-11 min-w-0 flex-1 basis-24 items-center leading-tight font-semibold text-balance"
        >
          {site.name}
        </Link>
        {/* On small screens the account stays next to the name and the links go below. */}
        <nav aria-label="Principal" className="contents">
          <ul className="order-last flex w-full flex-wrap gap-x-3 text-sm md:order-none md:w-auto md:gap-x-5 md:text-base">
            {links.map(([href, label]) => (
              <li key={href}>
                <NavLink href={href} label={label} />
              </li>
            ))}
          </ul>
          {user ? (
            <UserMenu name={user.name} admin={isAdmin(user)} />
          ) : (
            <NavLink href="/entrar" label="Entrar" />
          )}
        </nav>
        <ThemeToggle />
      </div>
    </header>
  );
}
