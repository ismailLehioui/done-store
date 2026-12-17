import { Request, Response } from "express";
import httpStatus from "http-status";
import catchAsync from "../../../shared/catchAsync";
import sendResponse from "../../../shared/sendResponse";
import ApiError from "../../errors/apiError";
import { ShopService } from "./shop.service";
import { syncShopSchema } from "./shop.validation";

const userIdOf = (req: Request): string => {
    const id = (req.user as { id?: string } | undefined)?.id;
    if (!id) throw new ApiError(httpStatus.UNAUTHORIZED, "You are not authorized");
    return id;
};

const getMine = catchAsync(async (req: Request, res: Response) => {
    const data = await ShopService.getMine(userIdOf(req));
    sendResponse(res, { statusCode: httpStatus.OK, success: true, data });
});

const replaceMine = catchAsync(async (req: Request, res: Response) => {
    const parsed = syncShopSchema.safeParse(req.body);
    if (!parsed.success) throw new ApiError(httpStatus.BAD_REQUEST, "Invalid cart or favourites");
    const data = await ShopService.replaceMine(userIdOf(req), parsed.data);
    sendResponse(res, { statusCode: httpStatus.OK, success: true, message: "Cart and favourites saved", data });
});

export const ShopController = { getMine, replaceMine };
