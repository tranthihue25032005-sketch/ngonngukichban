import { Router } from "express";
import {
  getSalaries,
  getSalaryById,
  createSalary,
  updateSalary,
  deleteSalary,
  paySalary
} from "./employeeSalary.controller.js";
import { authenticate, authorize } from "../../middlewares/auth.middleware.js";

const router = Router();

// Only ADMIN can access salary management
router.use(authenticate, authorize("ADMIN"));

router.get("/", getSalaries);
router.post("/", createSalary);
router.get("/:id", getSalaryById);
router.put("/:id", updateSalary);
router.delete("/:id", deleteSalary);
router.patch("/:id/pay", paySalary);

export default router;
