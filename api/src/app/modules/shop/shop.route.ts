import express from "express";
import { AuthUser } from "../../../enums/user";
import auth from "../../middlewares/auth";
import { ShopController } from "./shop.controller";

const router = express.Router();
const signedIn = auth(AuthUser.CUSTOMER, AuthUser.ADMIN, AuthUser.SUPER_ADMIN);

// Each user only ever reads/writes their own cart (userId comes from the token).
router.get("/me", signedIn, ShopController.getMine);
router.put("/me", signedIn, ShopController.replaceMine);

export const ShopRoutes = router;
