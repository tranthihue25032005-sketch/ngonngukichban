import { Router } from "express";
import { validate } from "../../middlewares/validate.js";
import { authenticate } from "../../middlewares/auth.middleware.js";
import * as controller from "./auth.controller.js";
import { registerSchema, loginSchema, updateProfileSchema, changePasswordSchema } from "./auth.validation.js";

const router = Router();

router.get("/check-exists", controller.checkExists);
router.post("/register", validate(registerSchema), controller.register);
router.post("/login", validate(loginSchema), controller.login);

router.put("/profile", authenticate, validate(updateProfileSchema), controller.updateMyProfile);
router.patch("/profile", authenticate, validate(updateProfileSchema), controller.updateMyProfile);
router.put("/change-password", authenticate, validate(changePasswordSchema), controller.changeMyPassword);
router.patch("/change-password", authenticate, validate(changePasswordSchema), controller.changeMyPassword);

export default router;
