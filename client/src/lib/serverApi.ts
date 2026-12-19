import { getBaseUrl } from '@/helpers/config/envConfig';
import { Announcement } from '@/types/announcements';

/** How long Vercel keeps the server-rendered homepage before refreshing it in the background. */
export const HOME_REVALIDATE_SECONDS = 60;
const SERVER_FETCH_TIMEOUT_MS = 5000;

/**
 * Homepage carousel announcements, fetched on the server so the hero image is in the HTML
 * (the browser can download it right away: better LCP). Never throws: on any failure it returns
 * null and the carousel falls back to loading in the browser, as before.
 */
export const getHeroAnnouncements = async (): Promise<Announcement[] | null> => {
    try {
        const response = await fetch(`${getBaseUrl()}/announcements`, {
            next: { revalidate: HOME_REVALIDATE_SECONDS },
            signal: AbortSignal.timeout(SERVER_FETCH_TIMEOUT_MS),
        });
        if (!response.ok) return null;
        const body = await response.json();
        return Array.isArray(body?.data) ? (body.data as Announcement[]) : null;
    } catch {
        return null;
    }
};
