import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // English is served at "/"; keep old or guessed /en links working.
  async redirects() {
    return [{ source: "/en", destination: "/", permanent: true }];
  },
};

export default nextConfig;
