import type { Metadata } from "next";
import { connection } from "next/server";
import type { ReactNode } from "react";
import { PrivacyNotice } from "@/components/privacy-notice";
import { ServiceWorker } from "@/components/service-worker";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { analyticsScript } from "@/lib/analytics";
import { getEnv } from "@/lib/env";
import { site } from "@/lib/site";
import { themeScript } from "@/lib/theme";
import "./globals.css";

export async function generateMetadata(): Promise<Metadata> {
  await connection(); // the address is only known at runtime, not when the image is built
  return {
    metadataBase: new URL(getEnv().BETTER_AUTH_URL),
    title: { default: site.name, template: `%s | ${site.name}` },
    description: site.description,
    alternates: { canonical: "./" },
    openGraph: { siteName: site.name, locale: "pt_BR", type: "website" },
    twitter: { card: "summary_large_image" },
  };
}

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    // The script changes <html> before React starts.
    <html lang="pt-BR" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
        {process.env.NODE_ENV === "production" && (
          <script dangerouslySetInnerHTML={{ __html: analyticsScript }} />
        )}
      </head>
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
        <ServiceWorker />
      </body>
    </html>
  );
}
