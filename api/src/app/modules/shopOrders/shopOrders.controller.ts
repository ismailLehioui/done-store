import { Request, Response } from "express";
import httpStatus from "http-status";
import catchAsync from "../../../shared/catchAsync";
import sendResponse from "../../../shared/sendResponse";
import ApiError from "../../errors/apiError";
import { ShopOrdersService } from "./shopOrders.service";
import { createShopOrderSchema, updateShopOrderStatusSchema } from "./shopOrders.validation";

const userIdOf = (req: Request) => (req.user as { id?: string } | undefined)?.id;

const create = catchAsync(async (req: Request, res: Response) => {
    const parsed = createShopOrderSchema.safeParse(req.body);
    if (!parsed.success) throw new ApiError(httpStatus.BAD_REQUEST, parsed.error.issues[0]?.message || "Commande invalide");
    const data = await ShopOrdersService.create(parsed.data, userIdOf(req));
    sendResponse(res, { statusCode: httpStatus.CREATED, success: true, message: "Commande enregistrée", data });
});

const list = catchAsync(async (req: Request, res: Response) => {
    const result = await ShopOrdersService.list(req.query);
    sendResponse(res, { statusCode: httpStatus.OK, success: true, meta: result.meta, data: result.data });
});

const mine = catchAsync(async (req: Request, res: Response) => {
    const id = userIdOf(req);
    if (!id) throw new ApiError(httpStatus.UNAUTHORIZED, "Connectez-vous");
    const data = await ShopOrdersService.mine(id);
    sendResponse(res, { statusCode: httpStatus.OK, success: true, data });
});

const getById = catchAsync(async (req: Request, res: Response) => {
    const data = await ShopOrdersService.getById(req.params.id);
    sendResponse(res, { statusCode: httpStatus.OK, success: true, data });
});

const updateStatus = catchAsync(async (req: Request, res: Response) => {
    const parsed = updateShopOrderStatusSchema.safeParse(req.body);
    if (!parsed.success) throw new ApiError(httpStatus.BAD_REQUEST, parsed.error.issues[0]?.message || "Statut invalide");
    const data = await ShopOrdersService.updateStatus(req.params.id, parsed.data.status);
    sendResponse(res, { statusCode: httpStatus.OK, success: true, message: "Statut mis à jour", data });
});

export const ShopOrdersController = { create, list, mine, getById, updateStatus };
