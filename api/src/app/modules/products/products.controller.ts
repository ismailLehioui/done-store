import { Request, Response } from "express";
import httpStatus from "http-status";
import ApiError from "../../errors/apiError";
import catchAsync from "../../../shared/catchAsync";
import sendResponse from "../../../shared/sendResponse";
import { ProductsService } from "./products.service";
import {
    CategoryInput,
    categoryInputSchema,
    productQuerySchema,
} from "./products.validation";

const parseQuery = (req: Request) => {
    const parsed = productQuerySchema.safeParse(req.query);
    if (!parsed.success) {
        throw new ApiError(httpStatus.BAD_REQUEST, parsed.error.issues[0]?.message || "Invalid product filters");
    }
    return parsed.data;
};

const parseCategory = (value: unknown): CategoryInput => {
    const parsed = categoryInputSchema.safeParse(value);
    if (!parsed.success) {
        throw new ApiError(httpStatus.BAD_REQUEST, parsed.error.issues[0]?.message || "Invalid category data");
    }
    return parsed.data;
};

const parseCategoryUpdate = (value: unknown): Partial<CategoryInput> => {
    const parsed = categoryInputSchema.partial().safeParse(value);
    if (!parsed.success) {
        throw new ApiError(httpStatus.BAD_REQUEST, parsed.error.issues[0]?.message || "Invalid category data");
    }
    return parsed.data;
};

// Category forms are sent as multipart ("data" JSON + optional "image" file) or as plain JSON.
const categoryBody = (req: Request): unknown => {
    if (typeof req.body?.data !== "string") return req.body;
    try {
        return JSON.parse(req.body.data);
    } catch {
        throw new ApiError(httpStatus.BAD_REQUEST, "Category data must be valid JSON");
    }
};

const getCategories = catchAsync(async (_req: Request, res: Response) => {
    const data = await ProductsService.getCategories();
    sendResponse(res, {
        statusCode: httpStatus.OK,
        success: true,
        data,
    });
});

const getAdminCategories = catchAsync(async (_req: Request, res: Response) => {
    const data = await ProductsService.getCategories(false);
    sendResponse(res, {
        statusCode: httpStatus.OK,
        success: true,
        data,
    });
});

const createCategory = catchAsync(async (req: Request, res: Response) => {
    const data = await ProductsService.createCategory(parseCategory(categoryBody(req)), req.file);
    sendResponse(res, {
        statusCode: httpStatus.CREATED,
        success: true,
        message: "Category created",
        data,
    });
});

const updateCategory = catchAsync(async (req: Request, res: Response) => {
    const data = await ProductsService.updateCategory(req.params.id, parseCategoryUpdate(categoryBody(req)), req.file);
    sendResponse(res, {
        statusCode: httpStatus.OK,
        success: true,
        message: "Category updated",
        data,
    });
});

const deleteCategory = catchAsync(async (req: Request, res: Response) => {
    await ProductsService.deleteCategory(req.params.id);
    sendResponse(res, {
        statusCode: httpStatus.OK,
        success: true,
        message: "Category deleted",
    });
});

const getPublishedProducts = catchAsync(async (req: Request, res: Response) => {
    const result = await ProductsService.getPublishedProducts(parseQuery(req));
    sendResponse(res, {
        statusCode: httpStatus.OK,
        success: true,
        data: result.data,
        meta: result.meta,
    });
});

const getAdminProducts = catchAsync(async (req: Request, res: Response) => {
    const result = await ProductsService.getAdminProducts(parseQuery(req));
    sendResponse(res, {
        statusCode: httpStatus.OK,
        success: true,
        data: result.data,
        meta: result.meta,
    });
});

const getPublishedProduct = catchAsync(async (req: Request, res: Response) => {
    const data = await ProductsService.getPublishedProduct(req.params.slug);
    if (!data) throw new ApiError(httpStatus.NOT_FOUND, "Product not found");
    sendResponse(res, {
        statusCode: httpStatus.OK,
        success: true,
        data,
    });
});

const getUpgrades = catchAsync(async (req: Request, res: Response) => {
    const data = await ProductsService.getUpgrades(req.params.slug);
    sendResponse(res, { statusCode: httpStatus.OK, success: true, data });
});

const createProduct = catchAsync(async (req: Request, res: Response) => {
    const data = await ProductsService.createProduct(req);
    sendResponse(res, {
        statusCode: httpStatus.CREATED,
        success: true,
        message: "Product created",
        data,
    });
});

const updateProduct = catchAsync(async (req: Request, res: Response) => {
    const data = await ProductsService.updateProduct(req);
    sendResponse(res, {
        statusCode: httpStatus.OK,
        success: true,
        message: "Product updated",
        data,
    });
});

const deleteProduct = catchAsync(async (req: Request, res: Response) => {
    await ProductsService.deleteProduct(req.params.id);
    sendResponse(res, {
        statusCode: httpStatus.OK,
        success: true,
        message: "Product deleted",
    });
});

export const ProductsController = {
    getCategories,
    getAdminCategories,
    createCategory,
    updateCategory,
    deleteCategory,
    getPublishedProducts,
    getAdminProducts,
    getPublishedProduct,
    getUpgrades,
    createProduct,
    updateProduct,
    deleteProduct,
};
