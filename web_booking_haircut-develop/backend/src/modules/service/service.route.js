import { Router } from "express";
import { validate } from "../../middlewares/validate.js";
import { authenticate, authorize } from "../../middlewares/auth.middleware.js";
import { USER_ROLES } from "../../lib/constants.js";
import * as controller from "./service.controller.js";
import {
  createServiceSchema,
  updateServiceSchema,
  bulkIdsSchema,
  bulkImportServicesSchema,
} from "./service.validation.js";

const router = Router();

router.get("/", controller.getAll);
router.get("/search", controller.searchServices);
router.post("/search/reindex", authenticate, authorize(USER_ROLES.ADMIN), controller.reindexSearch);
router.post("/bulk-delete", authenticate, authorize(USER_ROLES.ADMIN), validate(bulkIdsSchema), controller.bulkDelete);
router.post("/bulk-clone", authenticate, authorize(USER_ROLES.ADMIN), validate(bulkIdsSchema), controller.bulkClone);
router.post("/bulk-import", authenticate, authorize(USER_ROLES.ADMIN), validate(bulkImportServicesSchema), controller.bulkImport);
router.get("/:id", controller.getOne);
router.post("/", authenticate, authorize(USER_ROLES.ADMIN), validate(createServiceSchema), controller.create);
router.post("/:id/clone", authenticate, authorize(USER_ROLES.ADMIN), controller.cloneOne);
router.put("/:id", authenticate, authorize(USER_ROLES.ADMIN), validate(updateServiceSchema), controller.update);
router.delete("/:id", authenticate, authorize(USER_ROLES.ADMIN), controller.remove);

export default router;
