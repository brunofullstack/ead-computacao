import { existsSync } from "node:fs";
import path from "node:path";
import type { NextConfig } from "next";
import { readerOrigins } from "./lib/book-reader";

const root = path.join(import.meta.dirname, "../..");
const envFile = path.join(root, ".env");
// Variables that are already set win over the file.
if (existsSync(envFile)) process.loadEnvFile(envFile);

const isDev = process.env.NODE_ENV === "development";
// Google Tag Manager and Analytics
const google = "https://*.googletagmanager.com https://*.google-analytics.com";
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline' https://*.googletagmanager.com${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  `img-src 'self' data: ${google}`,
  `connect-src 'self' ${google} https://*.analytics.google.com`,
  `frame-src 'self' https://www.youtube-nocookie.com ${readerOrigins.join(" ")}`,
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "object-src 'none'",
].join("; ");

const config: NextConfig = {
  transpilePackages: ["@ead/core", "@ead/db"],
  serverExternalPackages: ["pg", "nodemailer"],
  output: process.env.BUILD_STANDALONE ? "standalone" : undefined,
  outputFileTracingRoot: root,
  outputFileTracingIncludes: { "/licencas": ["../../data/UPSTREAM_LICENSE"] },
  turbopack: { root },
  poweredByHeader: false,
  headers: async () => [
    {
      source: "/:path*",
      headers: [
        { key: "Content-Security-Policy", value: csp },
        { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
      ],
    },
    {
      // Books kept on this site, which its own pages may frame. Replaces the policy above.
      source: "/livros/:path*",
      headers: [{ key: "Content-Security-Policy", value: "frame-ancestors 'self'" }],
    },
  ],
};

export default config;
