import { Router } from "express";
import { StrategyController } from "../controllers/strategies";
import { validate } from "../middleware/validate.middleware";
import { createStrategyZSchema, updateStrategyZSchema } from "../models/strategy";
import { requireAuth } from "../middleware/auth.middleware";

const router = Router();
const controller = new StrategyController();

// the route layer maps each HTTP request to a controller method
router.get("/", requireAuth, controller.getAll);
router.get("/:id", requireAuth, controller.getById);
router.post("/", requireAuth, validate(createStrategyZSchema), controller.create);
router.put("/:id", requireAuth, validate(updateStrategyZSchema), controller.update);
router.delete("/:id", requireAuth, controller.delete);

export default router;
