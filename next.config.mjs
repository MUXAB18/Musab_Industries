/** @type {import('next').NextConfig} */
import path from "node:path";
import { fileURLToPath } from "node:url";
const nextConfig = {
  outputFileTracingRoot: path.dirname(fileURLToPath(import.meta.url)),
  // NEXT_DIST_DIR lets a production build run without overwriting a running dev server's .next folder.
  distDir: process.env.NEXT_DIST_DIR || ".next",
  serverExternalPackages: ["pg"],
  // Browser code builds the same links as the server, so it needs the optional per-business domains.
  env: {
    DOMAIN_CLOTHING: process.env.DOMAIN_CLOTHING ?? "",
    DOMAIN_LEATHER: process.env.DOMAIN_LEATHER ?? "",
    DOMAIN_SURGICAL: process.env.DOMAIN_SURGICAL ?? "",
  },
  poweredByHeader: false,
  async headers() {
    return [{ source: "/(.*)", headers: [
      { key: "X-Content-Type-Options", value: "nosniff" },
      { key: "X-Frame-Options", value: "SAMEORIGIN" },
      { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
    ] }];
  },
};
export default nextConfig;
