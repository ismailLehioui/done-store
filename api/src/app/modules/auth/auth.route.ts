import express, { NextFunction, Request, Response } from 'express';
import { AuthController } from './auth.controller';
import { CloudinaryHelper } from '../../../helpers/uploadHelper';
import { loginLimiter, signupLimiter } from '../../middlewares/rateLimit';

const router = express.Router();

router.post('/login', loginLimiter, AuthController.LoginUser);
router.post('/google', loginLimiter, AuthController.LoginWithGoogle);
router.post('/signup', 
    signupLimiter,
    CloudinaryHelper.upload.single('file'),
    (req: Request, res: Response, next: NextFunction)=>{
        return AuthController.SignUpUser(req, res, next)
    }
);

export const AuthRoutes = router;