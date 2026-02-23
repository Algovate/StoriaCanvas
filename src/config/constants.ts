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
} as const;
