import express from "express";
import { AuthUser } from "../../../enums/user";
import auth from "../../middlewares/auth";
import optionalAuth from "../../middlewares/optionalAuth";
import { orderLimiter } from "../../middlewares/rateLimit";
import { ShopOrdersController } from "./shopOrders.controller";

const router = express.Router();
const staff = auth(AuthUser.ADMIN, AuthUser.SUPER_ADMIN);
const signedIn = auth(AuthUser.CUSTOMER, AuthUser.ADMIN, AuthUser.SUPER_ADMIN);

// Visitors can order without an account; a signed-in customer's order is linked to their account.
router.post("/", orderLimiter, optionalAuth, ShopOrdersController.create);
router.get("/mine", signedIn, ShopOrdersController.mine);
router.get("/", staff, ShopOrdersController.list);
router.get("/:id", staff, ShopOrdersController.getById);
router.patch("/:id/status", staff, ShopOrdersController.updateStatus);

export const ShopOrderRoutes = router;
