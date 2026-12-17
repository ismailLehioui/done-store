export type AnnouncementPlacement = "slider" | "weekly-offers" | "flash-sale" | "new-arrivals";

export const announcementPlacementLabels: Record<AnnouncementPlacement, string> = {
    slider: "Carrousel d’accueil",
    "weekly-offers": "Bannière · Offres de la semaine",
    "flash-sale": "Bannière · Vente flash",
    "new-arrivals": "Bannière · Derniers arrivages",
};

export interface Announcement {
    id: string;
    title: string;
    subtitle?: string | null;
    badge?: string | null;
    image: string;
    ctaLabel?: string | null;
    ctaLink?: string | null;
    placement: AnnouncementPlacement;
    sortOrder: number;
    isActive: boolean;
    createdAt: string;
    updatedAt: string;
}
