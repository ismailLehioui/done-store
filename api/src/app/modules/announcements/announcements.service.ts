import { deleteImageIfUnused } from "../../../shared/imageCleanup";
import { Announcement } from "@prisma/client";
import { Request } from "express";
import httpStatus from "http-status";
import { CloudinaryHelper } from "../../../helpers/uploadHelper";
import prisma from "../../../shared/prisma";
import ApiError from "../../errors/apiError";
import { AnnouncementInput, announcementInputSchema } from "./announcements.validation";

const parseData = (value: unknown, partial: boolean): Partial<AnnouncementInput> => {
    if (typeof value !== "string") throw new ApiError(httpStatus.BAD_REQUEST, "Announcement data is required");
    let json: unknown;
    try {
        json = JSON.parse(value);
    } catch {
        throw new ApiError(httpStatus.BAD_REQUEST, "Announcement data must be valid JSON");
    }
    const schema = partial ? announcementInputSchema.partial() : announcementInputSchema;
    const parsed = schema.safeParse(json);
    if (!parsed.success) {
        throw new ApiError(httpStatus.BAD_REQUEST, parsed.error.issues[0]?.message || "Invalid announcement data");
    }
    return parsed.data;
};

const uploadImage = async (file?: Express.Multer.File): Promise<string | undefined> => {
    if (!file) return undefined;
    try {
        return (await CloudinaryHelper.uploadFile(file)).secure_url;
    } catch {
        throw new ApiError(httpStatus.EXPECTATION_FAILED, "Failed to upload announcement image");
    }
};

const emptyToNull = (value?: string | null) => (value ? value : null);

const getActive = (placement: string): Promise<Announcement[]> => prisma.announcement.findMany({
    where: { isActive: true, placement },
    orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
    take: 6,
});

const getAll = (): Promise<Announcement[]> => prisma.announcement.findMany({
    orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
});

const create = async (req: Request): Promise<Announcement> => {
    const data = parseData(req.body.data, false) as AnnouncementInput;
    const image = (await uploadImage(req.file)) || data.image;
    if (!image) throw new ApiError(httpStatus.BAD_REQUEST, "An image is required");

    return prisma.announcement.create({
        data: {
            title: data.title,
            subtitle: emptyToNull(data.subtitle),
            badge: emptyToNull(data.badge),
            ctaLabel: emptyToNull(data.ctaLabel),
            ctaLink: emptyToNull(data.ctaLink),
            image,
            placement: data.placement ?? "slider",
            sortOrder: data.sortOrder ?? 0,
            isActive: data.isActive ?? true,
        },
    });
};

const update = async (req: Request): Promise<Announcement> => {
    const existing = await prisma.announcement.findUnique({ where: { id: req.params.id } });
    if (!existing) throw new ApiError(httpStatus.NOT_FOUND, "Announcement not found");
    const data = parseData(req.body.data, true);
    const image = await uploadImage(req.file);

    const updated = await prisma.announcement.update({
        where: { id: existing.id },
        data: {
            ...(data.title !== undefined && { title: data.title }),
            ...(data.subtitle !== undefined && { subtitle: emptyToNull(data.subtitle) }),
            ...(data.badge !== undefined && { badge: emptyToNull(data.badge) }),
            ...(data.ctaLabel !== undefined && { ctaLabel: emptyToNull(data.ctaLabel) }),
            ...(data.ctaLink !== undefined && { ctaLink: emptyToNull(data.ctaLink) }),
            ...(data.placement !== undefined && { placement: data.placement }),
            ...(data.sortOrder !== undefined && { sortOrder: data.sortOrder }),
            ...(data.isActive !== undefined && { isActive: data.isActive }),
            ...((image || data.image) && { image: image || data.image }),
        },
    });
    // the picture was replaced: free the old file in Cloudinary
    if (updated.image !== existing.image) await deleteImageIfUnused(existing.image);
    return updated;
};

const remove = async (id: string): Promise<void> => {
    const existing = await prisma.announcement.findUnique({ where: { id } });
    if (!existing) throw new ApiError(httpStatus.NOT_FOUND, "Announcement not found");
    await prisma.announcement.delete({ where: { id } });
    await deleteImageIfUnused(existing.image);
};

export const AnnouncementService = { getActive, getAll, create, update, remove };
