/** @type {import('next').NextConfig} */
import path from "node:path";
import { fileURLToPath } from "node:url";
const nextConfig = {
  outputFileTracingRoot: path.dirname(fileURLToPath(import.meta.url)),

  poweredByHeader: false,
};
export default nextConfig;
