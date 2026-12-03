import type { NextConfig } from "next";

// Static export (decision D1): `next build` writes plain HTML, JS and CSS to `out/`.
// No server code, no API routes, nothing runs on Vercel at request time.
const nextConfig: NextConfig = {
  output: "export",
};

export default nextConfig;
