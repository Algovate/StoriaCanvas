/** @type {import('next').NextConfig} */
const nextConfig = {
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
