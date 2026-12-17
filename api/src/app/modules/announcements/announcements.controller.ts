import { Request, Response } from "express";
import httpStatus from "http-status";
import catchAsync from "../../../shared/catchAsync";
import sendResponse from "../../../shared/sendResponse";
import ApiError from "../../errors/apiError";
import { AnnouncementService } from "./announcements.service";
import { announcementPlacementSchema } from "./announcements.validation";

const getActive = catchAsync(async (req: Request, res: Response) => {
    const parsed = announcementPlacementSchema.default("slider").safeParse(req.query.placement);
    if (!parsed.success) throw new ApiError(httpStatus.BAD_REQUEST, "Unknown announcement placement");
    const data = await AnnouncementService.getActive(parsed.data);
    sendResponse(res, { statusCode: httpStatus.OK, success: true, data });
});

const getAll = catchAsync(async (_req: Request, res: Response) => {
    const data = await AnnouncementService.getAll();
    sendResponse(res, { statusCode: httpStatus.OK, success: true, data });
});

const create = catchAsync(async (req: Request, res: Response) => {
    const data = await AnnouncementService.create(req);
    sendResponse(res, { statusCode: httpStatus.CREATED, success: true, message: "Announcement created", data });
});

const update = catchAsync(async (req: Request, res: Response) => {
    const data = await AnnouncementService.update(req);
    sendResponse(res, { statusCode: httpStatus.OK, success: true, message: "Announcement updated", data });
});

const remove = catchAsync(async (req: Request, res: Response) => {
    await AnnouncementService.remove(req.params.id);
    sendResponse(res, { statusCode: httpStatus.OK, success: true, message: "Announcement deleted" });
});

export const AnnouncementController = { getActive, getAll, create, update, remove };
