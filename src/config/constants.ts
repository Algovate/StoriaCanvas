/**
 * Global configuration constants
 */

export const CONFIG = {
    // Volcengine / Seedream API Configuration
    SEEDREAM: {
        DEFAULT_ENDPOINT: 'https://ark.cn-beijing.volces.com',
        PROXY_ENDPOINT: '/api/volcengine',
        MODELS: {
            DEFAULT: 'doubao-seedream-4-5-251128',
            SEEDREAM_4_5: 'doubao-seedream-4-5-251128',
        },
        STORAGE_KEYS: {
            API_KEY: 'seedream_api_key',
        },
    },
    JIMENG: {
        PROXY_ENDPOINT: '/api/jimeng',
        MODELS: {
            IMAGE_DEFAULT: 'jimeng-4.5',
            VIDEO_DEFAULT: 'jimeng-video-3.0',
        },
        // Optional static region header for jimeng-api requests.
        // Keep empty to let the backend resolve region from token pool.
        DEFAULT_REGION: '',
    },
} as const;
