import { Router } from "express";
import { authenticate, authorize } from "../../middlewares/auth.middleware.js";
import { USER_ROLES } from "../../lib/constants.js";
import { validate } from "../../middlewares/validate.js";
import * as controller from "./review.controller.js";
import { createReviewSchema, updateReviewSchema } from "./review.validation.js";

const router = Router();

router.get("/", controller.getAll);
router.get("/summary", controller.getSummary);
router.get("/:id", controller.getOne);
router.post("/", authenticate, authorize(USER_ROLES.CUSTOMER), validate(createReviewSchema), controller.create);
router.put("/:id/moderate", authenticate, authorize(USER_ROLES.ADMIN), controller.moderateReview);
router.put("/:id", authenticate, authorize(USER_ROLES.CUSTOMER), validate(updateReviewSchema), controller.update);
router.delete("/:id", authenticate, authorize(USER_ROLES.ADMIN), controller.remove);

export default router;
