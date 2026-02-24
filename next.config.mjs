/** @type {import('next').NextConfig} */
const nextConfig = {
    async rewrites() {
        const jimengBaseUrl = process.env.JIMENG_API_BASE_URL || 'http://127.0.0.1:5100';
        return [
            {
                source: '/api/volcengine/:path*',
                destination: 'https://ark.cn-beijing.volces.com/:path*',
            },
            {
                source: '/api/jimeng/:path*',
                destination: `${jimengBaseUrl}/:path*`,
            },
        ]
    },
}

export default nextConfig
