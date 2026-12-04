import { Router } from "express";
import { validateQuery } from "../../middlewares/validate.js";
import { authenticate, authorize } from "../../middlewares/auth.middleware.js";
import { USER_ROLES } from "../../lib/constants.js";
import * as controller from "./invoice.controller.js";
import { getInvoicesSchema } from "./invoice.validation.js";

const router = Router();

router.get(
  "/",
  authenticate,
  authorize(USER_ROLES.ADMIN, USER_ROLES.RECEPTIONIST),
  validateQuery(getInvoicesSchema),
  controller.getInvoices,
);
router.get(
  "/:id",
  authenticate,
  authorize(USER_ROLES.ADMIN, USER_ROLES.RECEPTIONIST),
  controller.getInvoiceDetail,
);

export default router;
