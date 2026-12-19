import { deleteImageIfUnused } from "../../../shared/imageCleanup";
import { Prisma, Product, ProductCategory } from "@prisma/client";
import { Request } from "express";
import httpStatus from "http-status";
import { CloudinaryHelper } from "../../../helpers/uploadHelper";
import { IPaginationOtpions } from "../../../interfaces/pagination";
import prisma from "../../../shared/prisma";
import ApiError from "../../errors/apiError";
import {
    CategoryInput,
    productInputSchema,
    ProductInput,
    ProductQuery,
    ProductUpdateInput,
} from "./products.validation";

export const toSlug = (value: string) => value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

const rejectDuplicateKey = async <T>(operation: () => Promise<T>): Promise<T> => {
    try {
        return await operation();
    } catch (error) {
        if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
            throw new ApiError(httpStatus.CONFLICT, "A product or category with this name or slug already exists");
        }
        throw error;
    }
};

const parseFormData = (value: unknown): unknown => {
    if (typeof value !== "string") {
        throw new ApiError(httpStatus.BAD_REQUEST, "Product data is required");
    }

    try {
        return JSON.parse(value);
    } catch {
        throw new ApiError(httpStatus.BAD_REQUEST, "Product data must be valid JSON");
    }
};

const uploadImages = async (files: Express.Multer.File[] = []): Promise<string[]> => {
    try {
        const uploaded = await Promise.all(files.map((file) => CloudinaryHelper.uploadFile(file)));
        return uploaded.map((image) => image.secure_url);
    } catch {
        throw new ApiError(httpStatus.EXPECTATION_FAILED, "Failed to upload product images");
    }
};

const getCategories = async (activeOnly = true) => {
    return prisma.productCategory.findMany({
        where: activeOnly ? { isActive: true } : undefined,
        orderBy: { name: "asc" },
        // Public count only includes products visitors can actually see.
        include: { _count: { select: { products: activeOnly ? { where: { isPublished: true } } : true } } },
    });
};

const uploadCategoryImage = async (file?: Express.Multer.File): Promise<string | undefined> => {
    if (!file) return undefined;
    try {
        return (await CloudinaryHelper.uploadFile(file)).secure_url;
    } catch {
        throw new ApiError(httpStatus.EXPECTATION_FAILED, "Failed to upload category image");
    }
};

const createCategory = async (data: CategoryInput, file?: Express.Multer.File): Promise<ProductCategory> => {
    const image = (await uploadCategoryImage(file)) || data.image || null;
    return rejectDuplicateKey(() => prisma.productCategory.create({
        data: {
            name: data.name,
            slug: toSlug(data.slug || data.name),
            description: data.description || null,
            image,
            isActive: data.isActive ?? true,
        },
    }));
};

const updateCategory = async (
    id: string,
    data: Partial<CategoryInput>,
    file?: Express.Multer.File,
): Promise<ProductCategory> => {
    const existing = await prisma.productCategory.findUnique({ where: { id } });
    if (!existing) throw new ApiError(httpStatus.NOT_FOUND, "Category not found");
    const uploadedImage = await uploadCategoryImage(file);
    const updated = await rejectDuplicateKey(() => prisma.productCategory.update({
        where: { id },
        data: {
            ...(data.name !== undefined && { name: data.name }),
            ...(data.slug !== undefined && { slug: toSlug(data.slug || data.name || existing.name) }),
            ...(data.description !== undefined && { description: data.description || null }),
            ...(data.isActive !== undefined && { isActive: data.isActive }),
            ...(uploadedImage
                ? { image: uploadedImage }
                : data.image !== undefined && { image: data.image || null }),
        },
    }));
    // the picture was replaced or removed: free the old file in Cloudinary
    if (updated.image !== existing.image) await deleteImageIfUnused(existing.image);
    return updated;
};

const deleteCategory = async (id: string): Promise<void> => {
    const productCount = await prisma.product.count({ where: { categoryId: id } });
    if (productCount > 0) {
        throw new ApiError(httpStatus.CONFLICT, "Move or delete this category's products before deleting it");
    }
    const deleted = await prisma.productCategory.delete({ where: { id } });
    await deleteImageIfUnused(deleted.image);
};

/** Category fields public product pages use: avoids repeating description/image/dates in every product. */
const publicCategorySelect = { id: true, name: true, slug: true, isActive: true } satisfies Prisma.ProductCategorySelect;

const productWhere = (query: ProductQuery, publicOnly = true): Prisma.ProductWhereInput => {
    const conditions: Prisma.ProductWhereInput[] = [];
    if (publicOnly) {
        conditions.push({ isPublished: true }, { category: { isActive: true } });
    }
    else if (query.isPublished) conditions.push({ isPublished: query.isPublished === "true" });

    if (query.searchTerm) {
        conditions.push({
            OR: ["name", "brand", "model"].map((field) => ({
                [field]: { contains: query.searchTerm, mode: "insensitive" },
            })),
        });
    }
    if (query.category) conditions.push({ category: { slug: query.category } });
    if (query.condition) conditions.push({ condition: query.condition });
    if (query.minPrice !== undefined || query.maxPrice !== undefined) {
        conditions.push({
            price: {
                ...(query.minPrice !== undefined && { gte: new Prisma.Decimal(query.minPrice) }),
                ...(query.maxPrice !== undefined && { lte: new Prisma.Decimal(query.maxPrice) }),
            },
        });
    }
    if (query.available === "true") conditions.push({ stock: { gt: 0 } });
    if (query.available === "false") conditions.push({ stock: 0 });
    if (query.onSale === "true") {
        conditions.push(
            { oldPrice: { not: null } },
            { OR: [{ promoEndsAt: null }, { promoEndsAt: { gt: new Date() } }] },
        );
    }

    return { AND: conditions };
};

const getPublishedProducts = async (query: ProductQuery) => {
    const where = productWhere(query);
    const skip = (query.page - 1) * query.limit;
    const [data, total] = await Promise.all([
        prisma.product.findMany({
            where,
            include: { category: { select: publicCategorySelect } },
            skip,
            take: query.limit,
            orderBy: { [query.sortBy]: query.sortOrder },
        }),
        prisma.product.count({ where }),
    ]);

    return {
        data,
        meta: { page: query.page, limit: query.limit, total },
    };
};

/**
 * Upsell: up to 2 "better" products than this one: same category and brand, in stock, pricier but at
 * most +60 %. The same model (e.g. more storage) comes first, then the closest price.
 * Products without a brand (generic accessories) get none: the cart suggests accessories instead.
 */
const getUpgrades = async (slug: string) => {
    const product = await prisma.product.findFirst({
        where: { slug, isPublished: true },
        select: { id: true, price: true, brand: true, model: true, categoryId: true },
    });
    const brand = product?.brand?.trim();
    if (!product || !brand) return [];
    const price = new Prisma.Decimal(product.price);
    const candidates = await prisma.product.findMany({
        where: {
            id: { not: product.id },
            isPublished: true,
            category: { isActive: true },
            categoryId: product.categoryId,
            stock: { gt: 0 },
            brand: { equals: brand, mode: "insensitive" },
            price: { gt: price, lte: price.mul(1.6) },
        },
        include: { category: { select: publicCategorySelect } },
        orderBy: { price: "asc" },
        take: 8,
    });
    const model = product.model?.trim().toLowerCase();
    const sameModel = (item: { model: string | null }) => Boolean(model && item.model?.trim().toLowerCase() === model);
    return candidates
        .sort((first, second) => Number(sameModel(second)) - Number(sameModel(first)))
        .slice(0, 2);
};

const getAdminProducts = async (query: ProductQuery) => {
    const where = productWhere(query, false);
    const skip = (query.page - 1) * query.limit;
    const [data, total] = await Promise.all([
        prisma.product.findMany({
            where,
            include: { category: true },
            skip,
            take: query.limit,
            orderBy: { [query.sortBy]: query.sortOrder },
        }),
        prisma.product.count({ where }),
    ]);
    return { data, meta: { page: query.page, limit: query.limit, total } };
};

const getPublishedProduct = async (slug: string): Promise<Product | null> => {
    return prisma.product.findFirst({
        where: { slug, isPublished: true },
        include: { category: { select: publicCategorySelect } },
    });
};

const createProduct = async (req: Request): Promise<Product> => {
    const parsed = parseProductData(parseFormData(req.body.data));
    const files = (req.files as Express.Multer.File[] | undefined) || [];
    if ((parsed.images?.length || 0) + files.length > 8) {
        throw new ApiError(httpStatus.BAD_REQUEST, "A product can have up to 8 images");
    }
    const category = await prisma.productCategory.findUnique({ where: { id: parsed.categoryId } });
    if (!category || !category.isActive) {
        throw new ApiError(httpStatus.BAD_REQUEST, "Select an active product category");
    }

    assertValidPromo(parsed.price, parsed.oldPrice);
    const images = await uploadImages(files);
    const { categoryId, images: suppliedImages, ...data } = parsed;
    return rejectDuplicateKey(() => prisma.product.create({
        data: {
            ...data,
            slug: toSlug(data.slug || data.name),
            price: new Prisma.Decimal(data.price),
            oldPrice: data.oldPrice ? new Prisma.Decimal(data.oldPrice) : null,
            promoEndsAt: data.oldPrice ? data.promoEndsAt ?? null : null,
            category: { connect: { id: categoryId } },
            images: [...(suppliedImages || []), ...images],
        },
    }));
};

const updateProduct = async (req: Request): Promise<Product> => {
    const input = parseProductUpdateData(parseFormData(req.body.data));
    const existing = await prisma.product.findUnique({ where: { id: req.params.id } });
    if (!existing) throw new ApiError(httpStatus.NOT_FOUND, "Product not found");

    if (input.categoryId) {
        const category = await prisma.productCategory.findUnique({ where: { id: input.categoryId } });
        if (!category || !category.isActive) {
            throw new ApiError(httpStatus.BAD_REQUEST, "Select an active product category");
        }
    }

    const finalPrice = input.price ?? Number(existing.price);
    const finalOldPrice = input.oldPrice === undefined
        ? (existing.oldPrice === null ? null : Number(existing.oldPrice))
        : input.oldPrice;
    assertValidPromo(finalPrice, finalOldPrice);

    const files = (req.files as Express.Multer.File[] | undefined) || [];
    const images = input.images === undefined ? existing.images : input.images;
    if (images.length + files.length > 8) {
        throw new ApiError(httpStatus.BAD_REQUEST, "A product can have up to 8 images");
    }
    const uploadedImages = await uploadImages(files);
    const { categoryId, images: _images, ...data } = input;

    return rejectDuplicateKey(() => prisma.product.update({
        where: { id: req.params.id },
        data: {
            ...data,
            ...(data.slug !== undefined && { slug: toSlug(data.slug || data.name || existing.name) }),
            ...(data.price !== undefined && { price: new Prisma.Decimal(data.price) }),
            ...(data.oldPrice !== undefined && {
                oldPrice: data.oldPrice ? new Prisma.Decimal(data.oldPrice) : null,
            }),
            ...(!finalOldPrice && { promoEndsAt: null }),
            ...(categoryId !== undefined && { category: { connect: { id: categoryId } } }),
            images: [...images, ...uploadedImages],
        },
    }));
};

const assertValidPromo = (price: number, oldPrice?: number | null) => {
    if (oldPrice && oldPrice <= price) {
        throw new ApiError(httpStatus.BAD_REQUEST, "The old price must be greater than the current price");
    }
};

const parseProductData = (value: unknown): ProductInput => {
    const parsed = productInputSchema.safeParse(value);
    if (!parsed.success) {
        throw new ApiError(httpStatus.BAD_REQUEST, parsed.error.issues[0]?.message || "Invalid product data");
    }
    return parsed.data;
};

const parseProductUpdateData = (value: unknown): ProductUpdateInput => {
    const parsed = productInputSchema.partial().safeParse(value);
    if (!parsed.success) {
        throw new ApiError(httpStatus.BAD_REQUEST, parsed.error.issues[0]?.message || "Invalid product data");
    }
    return parsed.data;
};

export const ProductsService = {
    getUpgrades,
    buildProductWhere: productWhere,
    getCategories,
    createCategory,
    updateCategory,
    deleteCategory,
    getPublishedProducts,
    getAdminProducts,
    getPublishedProduct,
    createProduct,
    updateProduct,
    deleteProduct: async (id: string) => prisma.product.delete({ where: { id } }),
};
