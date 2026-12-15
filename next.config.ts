import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // The renderer of share cards is a compiled binary, which a bundler can't pack.
  serverExternalPackages: ['@resvg/resvg-js'],
};

export default nextConfig;
