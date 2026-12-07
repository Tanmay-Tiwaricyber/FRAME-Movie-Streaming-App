import type { NextConfig } from 'next';
const nextConfig: NextConfig = { images: { remotePatterns: [{ protocol: 'https', hostname: 'image.tmdb.org' }, { protocol: 'https', hostname: 'images.metahub.space' }, { protocol: 'https', hostname: 'episodes.metahub.space' }] } };
export default nextConfig;
