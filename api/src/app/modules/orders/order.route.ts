import express from 'express';
import auth from '../../middlewares/auth';
import { AuthUser } from '../../../enums/user';
import { OrderController } from './order.controller';

const router = express.Router();


router.get('/service/:serviceId',
auth(AuthUser.ADMIN, AuthUser.CUSTOMER, AuthUser.SUPER_ADMIN),
OrderController.getOrderByServiceId);

router.get('/:id',
    auth(AuthUser.ADMIN, AuthUser.CUSTOMER, AuthUser.SUPER_ADMIN),
    OrderController.getSingleOrder);

router.post('/',
    auth(AuthUser.ADMIN, AuthUser.SUPER_ADMIN), // only staff issues invoices
    OrderController.generateOrder);

router.get('/',
    auth(AuthUser.ADMIN, AuthUser.CUSTOMER, AuthUser.SUPER_ADMIN),
    OrderController.getAllOder);


router.delete('/:id',
    auth(AuthUser.ADMIN, AuthUser.SUPER_ADMIN),
    OrderController.deleteOrder);

// Repairs are paid in the shop: staff marks the invoice as paid.
router.patch('/:id/paid',
    auth(AuthUser.ADMIN, AuthUser.SUPER_ADMIN),
    OrderController.markPaid);


export const OrderRoutes = router;