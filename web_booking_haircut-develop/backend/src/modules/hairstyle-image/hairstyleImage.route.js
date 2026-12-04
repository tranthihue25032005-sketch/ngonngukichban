import { Router } from "express";
import { validate } from "../../middlewares/validate.js";
import * as controller from "./hairstyleImage.controller.js";
import {
  createHairstyleImageSchema,
  updateHairstyleImageSchema,
} from "./hairstyleImage.validation.js";

const router = Router();

router.get("/", controller.getAllHairstyle);
router.get("/:id", controller.getOne);
router.post("/", validate(createHairstyleImageSchema), controller.create);
router.put("/:id", validate(updateHairstyleImageSchema), controller.update);
router.delete("/:id", controller.remove);

export default router;
