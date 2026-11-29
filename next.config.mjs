/** @type {import('next').NextConfig} */
import path from "node:path";
import { fileURLToPath } from "node:url";
const nextConfig = {
  outputFileTracingRoot: path.dirname(fileURLToPath(import.meta.url)),
  // NEXT_DIST_DIR lets a production build run without overwriting a running dev server's .next folder.
  distDir: process.env.NEXT_DIST_DIR || ".next",
  serverExternalPackages: ["pg"],
  // The SEO panel sends long blog posts and backup files through server actions.
  experimental: { serverActions: { bodySizeLimit: "4mb" } },
  // Browser code builds the same links as the server, so it needs the optional per-business domains.
  env: {
    DOMAIN_CLOTHING: process.env.DOMAIN_CLOTHING ?? "",
    DOMAIN_LEATHER: process.env.DOMAIN_LEATHER ?? "",
    DOMAIN_SURGICAL: process.env.DOMAIN_SURGICAL ?? "",
  },
  poweredByHeader: false,
  // Content and email wording moved from the admin panel to automation. Old links still work.
  async redirects() {
    return [
      { source: "/admin/content/:path*", destination: "/automation/content/:path*", permanent: false },
      { source: "/admin/replies", destination: "/automation/replies", permanent: false },
    ];
  },
  async headers() {
    return [{ source: "/(.*)", headers: [
      { key: "X-Content-Type-Options", value: "nosniff" },
      { key: "X-Frame-Options", value: "SAMEORIGIN" },
      { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
    ] }];
  },
};
export default nextConfig;
