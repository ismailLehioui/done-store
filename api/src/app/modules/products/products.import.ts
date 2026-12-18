import { Prisma } from "@prisma/client";
import { Request, Response } from "express";
import httpStatus from "http-status";
import { v2 as cloudinary } from "cloudinary";
import { z } from "zod";
import catchAsync from "../../../shared/catchAsync";
import sendResponse from "../../../shared/sendResponse";
import prisma from "../../../shared/prisma";
import ApiError from "../../errors/apiError";
import { productInputSchema } from "./products.validation";
import { toSlug } from "./products.service";
import { CloudinaryHelper } from "../../../helpers/uploadHelper";
import config from "../../../config";

/*
 * Bulk product importer (admin only).
 * Searching the TechAPI dataset happens in the admin's browser; this module only
 * checks duplicates and saves reviewed products, a few at a time (Render free plan).
 */

const MAX_PRODUCTS_PER_REQUEST = 10;
const MAX_IMAGES = 8;
const IMAGE_TIMEOUT_MS = 15000;

/** "Apple iPhone 15 Pro (128 Go)" -> "apple iphone 15 pro 128 go" */
const normalize = (value?: string | null) => (value || "")
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

const duplicateQuerySchema = z.object({
    items: z.array(z.object({
        key: z.string().min(1).max(200),
        name: z.string().trim().min(1).max(160),
        brand: z.string().trim().max(120).optional().nullable(),
        model: z.string().trim().max(120).optional().nullable(),
    })).min(1).max(200),
});

const importProductSchema = productInputSchema.extend({
    key: z.string().min(1).max(200),
    /** Remote images to copy into our Cloudinary storage (never hotlinked). */
    imageUrls: z.array(z.string().url().startsWith("https://")).max(MAX_IMAGES).default([]),
    /** The admin saw the "similar product" warning and still wants a separate product. */
    allowSimilar: z.boolean().default(false),
});

const importBodySchema = z.object({
    products: z.array(importProductSchema).min(1).max(MAX_PRODUCTS_PER_REQUEST),
});

type SimilarProduct = { id: string; name: string; slug: string; brand: string | null; model: string | null };

/** Existing products with the same normalized name, or same brand + normalized model. */
const findSimilar = async (items: { key: string; name: string; brand?: string | null; model?: string | null }[]) => {
    const words = Array.from(new Set(items.map((item) => normalize(item.model || item.name).split(" ").slice(-2).join(" ")).filter(Boolean)));
    const candidates: SimilarProduct[] = await prisma.product.findMany({
        where: { OR: words.map((word) => ({ name: { contains: word.split(" ")[0], mode: "insensitive" as const } })) },
        select: { id: true, name: true, slug: true, brand: true, model: true },
        take: 500,
    });

    const result: Record<string, SimilarProduct[]> = {};
    items.forEach((item) => {
        const name = normalize(item.name);
        const brand = normalize(item.brand);
        const model = normalize(item.model);
        const slug = toSlug(item.name);
        const matches = candidates.filter((product) =>
            product.slug === slug ||
            normalize(product.name) === name ||
            (Boolean(model) && normalize(product.model) === model && (!brand || normalize(product.brand) === brand)),
        );
        if (matches.length) result[item.key] = matches.slice(0, 5);
    });
    return result;
};

const MAX_UPLOAD_BYTES = 8 * 1024 * 1024;
const ownCloudinaryPrefix = () => `https://res.cloudinary.com/${config.cloudinary.name}/`;

const copyImage = (url: string) => new Promise<string>((resolve, reject) => {
    // already in our storage (dropped / pasted in the importer): keep it as is
    if (config.cloudinary.name && url.startsWith(ownCloudinaryPrefix())) return resolve(url);
    const timer = setTimeout(() => reject(new Error("Image download timed out")), IMAGE_TIMEOUT_MS);
    cloudinary.uploader.upload(url, { resource_type: "image", folder: "products" })
        .then((result) => resolve(result.secure_url))
        .catch(reject)
        .finally(() => clearTimeout(timer));
});

const checkDuplicates = catchAsync(async (req: Request, res: Response) => {
    const parsed = duplicateQuerySchema.safeParse(req.body);
    if (!parsed.success) throw new ApiError(httpStatus.BAD_REQUEST, "Invalid duplicate check request");
    const data = await findSimilar(parsed.data.items);
    sendResponse(res, { statusCode: httpStatus.OK, success: true, data });
});

/** Creates the reviewed products one by one; one failure never stops the others. */
const importProducts = catchAsync(async (req: Request, res: Response) => {
    const parsed = importBodySchema.safeParse(req.body);
    if (!parsed.success) {
        const issue = parsed.error.issues[0];
        throw new ApiError(httpStatus.BAD_REQUEST, `Invalid import data: ${issue.path.join(".")} ${issue.message}`);
    }

    const categoryIds = Array.from(new Set(parsed.data.products.map((product) => product.categoryId)));
    const activeCategories = new Set((await prisma.productCategory.findMany({
        where: { id: { in: categoryIds }, isActive: true },
        select: { id: true },
    })).map((category) => category.id));
    const similar = await findSimilar(parsed.data.products);

    const results: { key: string; status: "created" | "duplicate" | "failed"; id?: string; slug?: string; message?: string; similar?: SimilarProduct[] }[] = [];
    for (const product of parsed.data.products) {
        const { key, imageUrls, allowSimilar, categoryId, images = [], slug, oldPrice, promoEndsAt, ...data } = product;
        if (similar[key] && !allowSimilar) {
            results.push({ key, status: "duplicate", message: "Un produit similaire existe déjà", similar: similar[key] });
            continue;
        }
        if (!activeCategories.has(categoryId)) {
            results.push({ key, status: "failed", message: "Catégorie inactive ou introuvable" });
            continue;
        }
        if (oldPrice && oldPrice <= data.price) {
            results.push({ key, status: "failed", message: "L’ancien prix doit être supérieur au prix" });
            continue;
        }
        try {
            const copied: string[] = [];
            for (const url of imageUrls.slice(0, MAX_IMAGES - images.length)) copied.push(await copyImage(url));
            const created = await prisma.product.create({
                data: {
                    ...data,
                    slug: toSlug(slug || data.name),
                    price: new Prisma.Decimal(data.price),
                    oldPrice: oldPrice ? new Prisma.Decimal(oldPrice) : null,
                    promoEndsAt: oldPrice ? promoEndsAt ?? null : null,
                    images: [...images, ...copied],
                    category: { connect: { id: categoryId } },
                },
                select: { id: true, slug: true },
            });
            results.push({ key, status: "created", id: created.id, slug: created.slug });
        } catch (error) {
            const isSlugTaken = error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002";
            console.error("[product import]", key, error);
            results.push({
                key,
                status: isSlugTaken ? "duplicate" : "failed",
                message: isSlugTaken ? "Un produit avec ce nom (slug) existe déjà" : "Échec de l’enregistrement ou du transfert des images",
            });
        }
    }

    sendResponse(res, { statusCode: httpStatus.OK, success: true, data: results });
});

/** Images dropped or pasted in the importer: stored in Cloudinary right away, URLs returned. */
const uploadImages = catchAsync(async (req: Request, res: Response) => {
    const files = (req.files as Express.Multer.File[] | undefined) || [];
    if (!files.length) throw new ApiError(httpStatus.BAD_REQUEST, "No image received");
    const invalid = files.find((file) => !file.mimetype.startsWith("image/") || file.size > MAX_UPLOAD_BYTES);
    if (invalid) throw new ApiError(httpStatus.BAD_REQUEST, "Only images up to 8 MB are accepted");
    try {
        const uploaded = await Promise.all(files.map((file) => CloudinaryHelper.uploadFile(file)));
        sendResponse(res, { statusCode: httpStatus.CREATED, success: true, data: uploaded.map((image) => image.secure_url) });
    } catch (error) {
        console.error("[product import] image upload", error);
        throw new ApiError(httpStatus.EXPECTATION_FAILED, "Failed to upload images");
    }
});

export const ProductImportController = { checkDuplicates, importProducts, uploadImages };
