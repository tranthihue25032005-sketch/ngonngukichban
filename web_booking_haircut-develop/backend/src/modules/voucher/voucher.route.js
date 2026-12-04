import { Router } from "express";
import { validate, validateQuery } from "../../middlewares/validate.js";
import { authenticate, authorize } from "../../middlewares/auth.middleware.js";
import { USER_ROLES } from "../../lib/constants.js";
import * as controller from "./voucher.controller.js";
import { getVouchersSchema, createVoucherSchema, updateVoucherSchema, updateVoucherStatusSchema, applyVoucherSchema } from "./voucher.validation.js";

const router = Router();

router.get("/", authenticate, authorize(USER_ROLES.ADMIN, USER_ROLES.RECEPTIONIST), validateQuery(getVouchersSchema), controller.getVouchers);

router.get("/available", authenticate, controller.getAvailableVouchers);

router.post("/apply", authenticate, validate(applyVoucherSchema), controller.applyVoucher);

router.get("/:id", authenticate, authorize(USER_ROLES.ADMIN, USER_ROLES.RECEPTIONIST), controller.getVoucherDetail);

router.post("/", authenticate, authorize(USER_ROLES.ADMIN), validate(createVoucherSchema), controller.createVoucher);

router.put("/:id", authenticate, authorize(USER_ROLES.ADMIN), validate(updateVoucherSchema), controller.updateVoucher);

router.patch("/:id/status", authenticate, authorize(USER_ROLES.ADMIN), validate(updateVoucherStatusSchema), controller.updateVoucherStatus);

export default router;
