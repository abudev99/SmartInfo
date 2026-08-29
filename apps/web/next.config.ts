import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  reactStrictMode: true,
  allowedDevOrigins: ['192.168.0.120', '0.0.0.0'],
  // compile-tailwind.ts reads tailwindcss's own CSS files straight off disk
  // at request time (see its loadStylesheet). Left bundled, Turbopack/Webpack
  // rewrite `require.resolve()` to a virtual `[project]/...` module id instead
  // of a real filesystem path, so `fs.readFile` on it fails with ENOENT. This
  // keeps the package external so Node resolves and reads the real files.
  serverExternalPackages: ['tailwindcss'],
};

export default nextConfig;
