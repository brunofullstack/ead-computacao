"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export function NavLink({ href, label }: { href: string; label: string }) {
  const pathname = usePathname();
  const current = pathname === href ? "page" : pathname.startsWith(`${href}/`) ? "true" : undefined;
  return (
    <Link
      href={href}
      aria-current={current}
      className="inline-flex min-h-11 items-center hover:underline aria-[current]:font-semibold aria-[current]:underline"
    >
      {label}
    </Link>
  );
}
