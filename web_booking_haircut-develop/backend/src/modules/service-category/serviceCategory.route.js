import { Router } from "express";
import { authenticate, authorize } from "../../middlewares/auth.middleware.js";
import { USER_ROLES } from "../../lib/constants.js";
import { validate } from "../../middlewares/validate.js";
import * as controller from "./serviceCategory.controller.js";
import {
  createServiceCategorySchema,
  updateServiceCategorySchema,
} from "./serviceCategory.validation.js";

const router = Router();

router.get("/", controller.getAll);
router.get("/:id", controller.getOne);
router.post("/", authenticate, authorize(USER_ROLES.ADMIN), validate(createServiceCategorySchema), controller.create);
router.put("/:id", authenticate, authorize(USER_ROLES.ADMIN), validate(updateServiceCategorySchema), controller.update);
router.delete("/:id", authenticate, authorize(USER_ROLES.ADMIN), controller.remove);

export default router;
