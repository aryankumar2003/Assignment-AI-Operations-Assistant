
import axios, { AxiosRequestConfig, AxiosResponse } from 'axios';

const MAX_RETRIES = 3;
const DELAY_MS = 1000;

export async function fetchWithRetry<T>(url: string, config?: AxiosRequestConfig): Promise<AxiosResponse<T>> {
    let lastError: any;

    for (let i = 0; i < MAX_RETRIES; i++) {
        try {
            return await axios.get<T>(url, config);
        } catch (error: any) {
            lastError = error;
            const status = error.response?.status;

            // Don't retry on client errors (4xx), except maybe 429
            if (status && status >= 400 && status < 500 && status !== 429) {
                throw error;
            }

            console.warn(`Attempt ${i + 1} failed for ${url}. Retrying in ${DELAY_MS}ms...`);
            await new Promise(resolve => setTimeout(resolve, DELAY_MS * Math.pow(2, i))); // Exponential backoff
        }
    }

    throw lastError;
}
