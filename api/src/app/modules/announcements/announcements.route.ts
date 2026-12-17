import express from "express";
import { CloudinaryHelper } from "../../../helpers/uploadHelper";
import { AuthUser } from "../../../enums/user";
import auth from "../../middlewares/auth";
import { AnnouncementController } from "./announcements.controller";

const router = express.Router();
const adminOnly = auth(AuthUser.ADMIN, AuthUser.SUPER_ADMIN);

router.get("/", AnnouncementController.getActive);
router.get("/admin", adminOnly, AnnouncementController.getAll);
router.post("/", adminOnly, CloudinaryHelper.upload.single("image"), AnnouncementController.create);
router.patch("/:id", adminOnly, CloudinaryHelper.upload.single("image"), AnnouncementController.update);
router.delete("/:id", adminOnly, AnnouncementController.remove);

export const AnnouncementRoutes = router;
