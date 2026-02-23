
/**
 * Converts an image URL (including blob: URLs) to a base64 string.
 * returns the full data URI (e.g. "data:image/png;base64,...")
 */
export async function urlToBase64(url: string): Promise<string> {
    // If it's already a data URL, return it as is
    if (url.startsWith('data:')) {
        return url;
    }

    try {
        const response = await fetch(url);
        const blob = await response.blob();
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onloadend = () => {
                if (typeof reader.result === 'string') {
                    resolve(reader.result);
                } else {
                    reject(new Error('Failed to convert blob to base64'));
                }
            };
            reader.onerror = reject;
            reader.readAsDataURL(blob);
        });
    } catch (error) {
        console.error('Error converting URL to base64:', error);
        throw error;
    }
}

/**
 * Strips the "data:image/xyz;base64," prefix from a data URI
 * to get the raw base64 string if needed by APIs.
 */
export function stripBase64Prefix(dataUri: string): string {
    return dataUri.replace(/^data:image\/[a-z]+;base64,/, '');
}
