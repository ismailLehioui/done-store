import express, { Request, Response } from 'express';
import httpStatus from 'http-status';
import auth from '../../middlewares/auth';
import { AuthUser } from '../../../enums/user';
import catchAsync from '../../../shared/catchAsync';
import sendResponse from '../../../shared/sendResponse';
import { StatsService } from './stats.service';

const router = express.Router();

router.get('/dashboard', auth(AuthUser.ADMIN, AuthUser.SUPER_ADMIN), catchAsync(async (_req: Request, res: Response) => {
    const data = await StatsService.getDashboard();
    sendResponse(res, { statusCode: httpStatus.OK, success: true, message: 'Dashboard statistics', data });
}));

export const StatsRoutes = router;
