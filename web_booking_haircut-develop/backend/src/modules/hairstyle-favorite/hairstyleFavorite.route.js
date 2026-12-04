import { Router } from "express";
import { validate } from "../../middlewares/validate.js";
import * as controller from "./hairstyleFavorite.controller.js";
import { createHairstyleFavoriteSchema } from "./hairstyleFavorite.validation.js";

const router = Router();

router.get("/", controller.getAll);
router.get("/:id", controller.getOne);
router.post("/", validate(createHairstyleFavoriteSchema), controller.create);
router.delete("/", controller.remove);

export default router;
