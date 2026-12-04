import { Router } from "express";
import { authenticate, authorize } from "../../middlewares/auth.middleware.js";
import { validate } from "../../middlewares/validate.js";
import { createCustomerSchema, updateCustomerSchema, updateStatusSchema } from "./user.validation.js";
import { getCustomers, getCustomerById, createCustomerApi, updateCustomerApi, updateCustomerStatusApi, resetCustomerPasswordApi } from "./user.controller.js";

const router = Router();

router.use(authenticate);
router.use(authorize("ADMIN"));

router.get("/", getCustomers);
router.post("/", validate(createCustomerSchema), createCustomerApi);
router.get("/:id", getCustomerById);
router.put("/:id", validate(updateCustomerSchema), updateCustomerApi);
router.patch("/:id/status", validate(updateStatusSchema), updateCustomerStatusApi);
router.post("/:id/reset-password", resetCustomerPasswordApi);

export default router;
