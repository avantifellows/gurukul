import { getCookie, setCookie } from 'cookies-next';
import { api } from './url';
import getFetchConfig from '@/api/fetchConfig';
import { getAuthCookieOptions } from '@/services/authCookies';

async function getToken(key: string): Promise<string | null> {
    return getCookie(key) as string | null;
}

const RETRY_DELAYS_MS = [1000, 3000];

/** Retries when there is no reply or a server error: neither means the session is invalid. */
async function fetchWithRetry(url: string, init: RequestInit): Promise<Response> {
    for (const delay of RETRY_DELAYS_MS) {
        try {
            const response = await fetch(url, init);
            if (response.status < 500) return response;
        } catch {
            // no reply; try again
        }
        await new Promise(resolve => setTimeout(resolve, delay));
    }
    return fetch(url, init);
}

export async function verifyToken() {
    try {
        const accessToken = await getToken('access_token');
        const refreshToken = await getToken('refresh_token');
        const url = api.portal.backend.baseUrl + api.portal.backend.verify;
        const refreshUrl = api.portal.backend.baseUrl + api.portal.backend.refreshToken;

        if (!accessToken) {
            return { isValid: false, message: 'Access token not found' };
        }

        const response = await fetchWithRetry(url, getFetchConfig(accessToken));
        const data = await response.json();

        if (!response.ok) {
            if (refreshToken && data.detail === "Signature has expired") {
                const refreshResponse = await fetchWithRetry(refreshUrl, {
                    method: 'POST',
                    ...getFetchConfig(refreshToken),
                });

                if (!refreshResponse.ok) {
                    throw new Error(`Error refreshing token: ${refreshResponse.statusText}`);
                }

                const refreshData = await refreshResponse.json();
                setCookie('access_token', refreshData.access_token, getAuthCookieOptions());
                window.location.reload();
                return { isValid: true };
            }

            throw new Error(`Error verifying token: ${response.statusText}`);
        }

        return { isValid: true, data };

    } catch (error) {
        return { isValid: false, message: error || 'Unknown error occurred' };
    }
}
