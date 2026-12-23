import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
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
