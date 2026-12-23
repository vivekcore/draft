import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  transpilePackages: ['@repo/ui', '@repo/common'],
  poweredByHeader: false,
};

export default nextConfig;
