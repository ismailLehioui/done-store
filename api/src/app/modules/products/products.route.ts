import { ProductImportController } from "./products.import";
import express from "express";
import { CloudinaryHelper } from "../../../helpers/uploadHelper";
import { AuthUser } from "../../../enums/user";
import auth from "../../middlewares/auth";
import { ProductsController } from "./products.controller";

const router = express.Router();
const adminOnly = auth(AuthUser.ADMIN, AuthUser.SUPER_ADMIN);

router.get("/categories/admin", adminOnly, ProductsController.getAdminCategories);
router.get("/categories", ProductsController.getCategories);
router.post("/categories", adminOnly, CloudinaryHelper.upload.single("image"), ProductsController.createCategory);
router.patch("/categories/:id", adminOnly, CloudinaryHelper.upload.single("image"), ProductsController.updateCategory);
router.delete("/categories/:id", adminOnly, ProductsController.deleteCategory);

router.get("/admin", adminOnly, ProductsController.getAdminProducts);
router.post("/import/duplicates", adminOnly, ProductImportController.checkDuplicates);
router.post("/import/images", adminOnly, CloudinaryHelper.upload.array("images", 8), ProductImportController.uploadImages);
router.post("/import", adminOnly, ProductImportController.importProducts);
router.get("/", ProductsController.getPublishedProducts);
router.get("/:slug/upgrades", ProductsController.getUpgrades);
router.get("/:slug", ProductsController.getPublishedProduct);
router.post("/", adminOnly, CloudinaryHelper.upload.array("images", 8), ProductsController.createProduct);
router.patch("/:id", adminOnly, CloudinaryHelper.upload.array("images", 8), ProductsController.updateProduct);
router.delete("/:id", adminOnly, ProductsController.deleteProduct);

export const ProductsRoutes = router;
