export interface Announcement {
    id: string;
    title: string;
    subtitle?: string | null;
    badge?: string | null;
    image: string;
    ctaLabel?: string | null;
    ctaLink?: string | null;
    sortOrder: number;
    isActive: boolean;
    createdAt: string;
    updatedAt: string;
}
