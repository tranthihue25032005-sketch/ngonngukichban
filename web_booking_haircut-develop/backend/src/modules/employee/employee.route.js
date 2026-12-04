import { Router } from "express";
import { authenticate, authorize } from "../../middlewares/auth.middleware.js";
import { validate } from "../../middlewares/validate.js";
import { createEmployeeSchema, updateEmployeeSchema, updateAccountStatusSchema } from "./employee.validation.js";
import { getEmployees, getEmployeeById, createEmployeeApi, updateEmployeeApi, updateEmployeeAccountStatusApi, resetEmployeePasswordApi, getPublicBarbers } from "./employee.controller.js";

const router = Router();

router.get("/public/barbers", getPublicBarbers);

router.use(authenticate);

router.get("/", authorize("ADMIN", "RECEPTIONIST"), getEmployees);
router.get("/:id", authorize("ADMIN", "RECEPTIONIST"), getEmployeeById);

router.use(authorize("ADMIN"));

router.post("/", validate(createEmployeeSchema), createEmployeeApi);
router.put("/:id", validate(updateEmployeeSchema), updateEmployeeApi);
router.patch("/:id/account-status", validate(updateAccountStatusSchema), updateEmployeeAccountStatusApi);
router.post("/:id/reset-password", resetEmployeePasswordApi);

export default router;
