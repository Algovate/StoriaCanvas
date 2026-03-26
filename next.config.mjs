import path from 'node:path';
import { fileURLToPath } from 'node:url';

const projectRoot = path.dirname(fileURLToPath(import.meta.url));

/** @type {import('next').NextConfig} */
const nextConfig = {
    turbopack: {
        root: projectRoot,
    },
    async rewrites() {
        return [
            {
                source: '/api/volcengine/:path*',
                destination: 'https://ark.cn-beijing.volces.com/:path*',
            },
        ]
    },
}

export default nextConfig
