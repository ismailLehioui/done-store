import { z } from "zod";
import { httpUrl } from "../../../shared/httpUrl";

export const ANNOUNCEMENT_PLACEMENTS = ["slider", "weekly-offers", "flash-sale", "new-arrivals"] as const;
export const announcementPlacementSchema = z.enum(ANNOUNCEMENT_PLACEMENTS);

const optionalText = (max: number) => z.string().trim().max(max).optional().nullable();

export const announcementInputSchema = z.object({
    title: z.string().trim().min(2).max(120),
    subtitle: optionalText(300),
    badge: optionalText(40),
    ctaLabel: optionalText(40),
    // Internal path ("/products?onSale=true") or absolute http(s) URL.
    ctaLink: z.string().trim().max(500)
        .refine((value) => value.startsWith("/") || /^https?:\/\//.test(value), "Link must start with / or http(s)://")
        .optional().nullable().or(z.literal("")),
    image: httpUrl().optional(),
    placement: announcementPlacementSchema.optional(),
    sortOrder: z.coerce.number().int().min(0).max(1000).optional(),
    isActive: z.boolean().optional(),
});

export type AnnouncementInput = z.infer<typeof announcementInputSchema>;
