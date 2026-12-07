import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  typescript: {
    ignoreBuildErrors: true,
  },
  webpack: (config) => {
    config.externals.push("pino-pretty", "lokijs", "encoding");
    config.resolve.fallback = {
      ...config.resolve.fallback,
      fs: false,
      net: false,
      tls: false, "@stripe/stripe-js": false, "@stripe/crypto": false, "@farcaster/mini-app-solana": false,
    };
    return config;
  },
};

export default nextConfig;
