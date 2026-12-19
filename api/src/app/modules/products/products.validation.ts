import { z } from "zod";
import { httpUrl } from "../../../shared/httpUrl";

const optionalText = z.string().trim().max(120).optional().nullable();

export const productInputSchema = z.object({
    name: z.string().trim().min(2).max(160),
    slug: z.string().trim().max(180).optional(),
    description: z.string().trim().min(1).max(5000),
    brand: optionalText,
    model: optionalText,
    price: z.coerce.number().positive().max(9999999.999),
    oldPrice: z.coerce.number().positive().max(9999999.999).optional().nullable(),
    promoEndsAt: z.coerce.date().optional().nullable(),
    condition: z.enum(["new", "used"]),
    stock: z.coerce.number().int().min(0).max(1000000),
    categoryId: z.string().uuid(),
    images: z.array(httpUrl()).max(8).optional(),
    isPublished: z.boolean().optional(),
});

export const categoryInputSchema = z.object({
    name: z.string().trim().min(2).max(100),
    slug: z.string().trim().max(120).optional(),
    description: z.string().trim().max(500).optional().nullable(),
    image: httpUrl().optional().nullable(),
    isActive: z.boolean().optional(),
});

export const productQuerySchema = z.object({
    searchTerm: z.string().trim().max(100).optional(),
    category: z.string().trim().max(120).optional(),
    condition: z.enum(["new", "used"]).optional(),
    minPrice: z.coerce.number().min(0).optional(),
    maxPrice: z.coerce.number().min(0).optional(),
    available: z.enum(["true", "false"]).optional(),
    onSale: z.enum(["true"]).optional(),
    isPublished: z.enum(["true", "false"]).optional(),
    page: z.coerce.number().int().positive().default(1),
    limit: z.coerce.number().int().positive().max(100).default(12),
    sortBy: z.enum(["createdAt", "price", "name"]).default("createdAt"),
    sortOrder: z.enum(["asc", "desc"]).default("desc"),
}).refine(
    ({ minPrice, maxPrice }) => minPrice === undefined || maxPrice === undefined || minPrice <= maxPrice,
    { path: ["maxPrice"], message: "Maximum price must be greater than or equal to minimum price" },
);

export type ProductInput = z.infer<typeof productInputSchema>;
export type ProductUpdateInput = Partial<ProductInput>;
export type CategoryInput = z.infer<typeof categoryInputSchema>;
export type ProductQuery = z.infer<typeof productQuerySchema>;
