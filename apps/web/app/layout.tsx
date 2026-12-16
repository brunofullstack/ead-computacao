import type { Metadata } from "next";
import { connection } from "next/server";
import type { ReactNode } from "react";
import { PrivacyNotice } from "@/components/privacy-notice";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { getEnv } from "@/lib/env";
import { site } from "@/lib/site";
import "./globals.css";

const description =
  "Estude Ciência da Computação com aulas gratuitas de universidades brasileiras, em português.";

export async function generateMetadata(): Promise<Metadata> {
  await connection(); // the address is only known at runtime, not when the image is built
  return {
    metadataBase: new URL(getEnv().BETTER_AUTH_URL),
    title: { default: site.name, template: `%s | ${site.name}` },
    description,
    alternates: { canonical: "./" },
    openGraph: { siteName: site.name, locale: "pt_BR", type: "website" },
    twitter: { card: "summary_large_image" },
  };
}

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="pt-BR">
      <body className="flex min-h-dvh flex-col">
        <a href="#conteudo" className="sr-only focus:not-sr-only focus:p-3">
          Pular para o conteúdo
        </a>
        <PrivacyNotice />
        <SiteHeader />
        <main
          id="conteudo"
          tabIndex={-1}
          className="outline-none mx-auto w-full max-w-5xl flex-1 px-4 py-10"
        >
          {children}
        </main>
        <SiteFooter />
      </body>
    </html>
  );
}
