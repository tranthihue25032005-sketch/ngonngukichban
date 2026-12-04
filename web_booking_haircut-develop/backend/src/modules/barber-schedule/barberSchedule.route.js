import { Router } from "express";
import { validateQuery, validate } from "../../middlewares/validate.js";
import { authenticate, authorize } from "../../middlewares/auth.middleware.js";
import { USER_ROLES } from "../../lib/constants.js";
import * as controller from "./barberSchedule.controller.js";
import { getSchedulesSchema, createScheduleSchema, updateScheduleSchema, bulkUpsertSchedulesSchema } from "./barberSchedule.validation.js";

const router = Router();

router.get("/", authenticate, authorize(USER_ROLES.ADMIN), validateQuery(getSchedulesSchema), controller.getBarberSchedules);

router.get("/me", authenticate, authorize(USER_ROLES.BARBER), controller.getMySchedules);

router.get("/:id", authenticate, authorize(USER_ROLES.ADMIN), controller.getBarberScheduleDetail);

router.post("/", authenticate, authorize(USER_ROLES.ADMIN), validate(createScheduleSchema), controller.createBarberSchedule);

router.post("/bulk", authenticate, authorize(USER_ROLES.ADMIN), validate(bulkUpsertSchedulesSchema), controller.bulkUpsertSchedules);

router.put("/:id", authenticate, authorize(USER_ROLES.ADMIN), validate(updateScheduleSchema), controller.updateBarberSchedule);

router.delete("/:id", authenticate, authorize(USER_ROLES.ADMIN), controller.deleteBarberSchedule);

export default router;
