import { Router } from "express";
import { SnipeController } from "../controllers/snipes";
import { validate } from "../middleware/validate.middleware";
import { createSnipeZSchema, updateSnipeZSchema } from "../models/snipe";
import { requireAuth } from "../middleware/auth.middleware";

const router = Router();
const controller = new SnipeController();

router.get("/", requireAuth, controller.getAll);
router.get("/:id", requireAuth, controller.getById);
router.post("/", requireAuth, validate(createSnipeZSchema), controller.create);
router.put("/:id", requireAuth, validate(updateSnipeZSchema), controller.update);
router.delete("/:id", requireAuth, controller.delete);

export default router;
