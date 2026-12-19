import express, { NextFunction, Request, Response } from 'express';
import { UserController } from './users.controller';
import auth from '../../middlewares/auth';
import { AuthUser } from '../../../enums/user';
import { CloudinaryHelper } from '../../../helpers/uploadHelper';

const router = express.Router();

const staff = auth(AuthUser.ADMIN, AuthUser.SUPER_ADMIN);

// Team ("Équipe"): everyone in the staff can read it, only a super admin can change it (checked in the service too).
router.get('/admins', staff, UserController.getAdminUsers);
router.post('/team', auth(AuthUser.SUPER_ADMIN), UserController.promoteToAdmin);
router.patch('/team/:id/revoke', auth(AuthUser.SUPER_ADMIN), UserController.revokeAdmin);

router.get('/:id', auth(AuthUser.ADMIN, AuthUser.SUPER_ADMIN, AuthUser.CUSTOMER), UserController.getSingleUser);
router.get('/', staff, UserController.getAllUser);
router.delete('/:id', staff, UserController.deleteUser);
router.patch('/:id',
    auth(AuthUser.ADMIN, AuthUser.SUPER_ADMIN, AuthUser.CUSTOMER),
    CloudinaryHelper.upload.single('file'),
    (req: Request, res: Response, next: NextFunction) => {
        return UserController.updateUser(req, res, next)
    }

);

export const UserRoutes = router;