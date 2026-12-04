import { Router } from "express";
import { authenticate, authorize } from "../../middlewares/auth.middleware.js";
import { validateQuery } from "../../middlewares/validate.js";
import { USER_ROLES } from "../../lib/constants.js";
import * as controller from "./revenue.controller.js";
import { getRevenuesSchema, getStatisticsSchema } from "./revenue.validation.js";

const router = Router();

router.use(authenticate);

router.get("/barber-incomes", authorize(USER_ROLES.ADMIN, USER_ROLES.BARBER), validateQuery(getStatisticsSchema), controller.getBarberIncomes);
router.get("/barber-incomes/:barberId", authorize(USER_ROLES.ADMIN, USER_ROLES.BARBER), validateQuery(getStatisticsSchema), controller.getBarberIncomeDetails);

router.use(authorize(USER_ROLES.ADMIN));
router.get("/dashboard", controller.getDashboardMetrics);
router.get("/export", validateQuery(getRevenuesSchema), controller.exportRevenue);
router.get("/statistics", validateQuery(getStatisticsSchema), controller.getStatistics);
router.get("/", validateQuery(getRevenuesSchema), controller.getRevenues);

export default router;
