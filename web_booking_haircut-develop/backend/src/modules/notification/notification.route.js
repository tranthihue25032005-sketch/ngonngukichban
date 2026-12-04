import { Router } from "express";
import { validate } from "../../middlewares/validate.js";
import { authenticate, authorize } from "../../middlewares/auth.middleware.js";
import { USER_ROLES } from "../../lib/constants.js";
import * as controller from "./notification.controller.js";
import { createNotificationSchema } from "./notification.validation.js";

const router = Router();

router.get("/", authenticate, controller.getUserNotifications);
router.put("/read-all", authenticate, controller.markAllAsRead);
router.put("/:id/read", authenticate, controller.markAsRead);
router.delete("/:id", authenticate, controller.deleteNotification);
router.delete("/", authenticate, controller.deleteAllNotifications);
router.post("/", authenticate, authorize(USER_ROLES.ADMIN), validate(createNotificationSchema), controller.create);

export default router;
