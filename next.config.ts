import type { NextConfig } from 'next';

// Empty in development. Production sets BASE_PATH=/twc-portal in frontend/.env, so the app
// can share a domain with other apps. Both values are fixed at build time.
const basePath = process.env.BASE_PATH ?? '';

const nextConfig: NextConfig = {
  basePath,
  env: { NEXT_PUBLIC_BASE_PATH: basePath },
  poweredByHeader: false,
  // Stops `next dev` from creating frontend/AGENTS.md.
  agentRules: false,
  experimental: { agentUpgrade: false },
  // The browser only ever talks to this server, so login cookies stay first-party.
  async rewrites() {
    // API_URL comes from frontend/.env
    const api = process.env.API_URL ?? 'http://localhost:4000';
    return [{ source: '/api/v1/:path*', destination: `${api}/api/v1/:path*` }];
  },
};

export default nextConfig;
