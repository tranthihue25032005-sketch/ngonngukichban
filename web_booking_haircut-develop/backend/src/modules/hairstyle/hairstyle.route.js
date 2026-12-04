import { Router } from "express";
import { validate } from "../../middlewares/validate.js";
import * as controller from "./hairstyle.controller.js";
import {
  createHairstyleSchema,
  updateHairstyleSchema,
} from "./hairstyle.validation.js";

const router = Router();

router.get("/", controller.getAll);
router.get("/:id", controller.getOne);
router.post("/", validate(createHairstyleSchema), controller.create);
router.put("/:id", validate(updateHairstyleSchema), controller.update);
router.delete("/:id", controller.remove);

export default router;
