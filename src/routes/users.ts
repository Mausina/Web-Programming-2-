import { Router } from "express";
import { UserController } from "../controllers/users";
import { requireAuth } from "../middleware/auth.middleware";

const router = Router();
const controller = new UserController();

router.get("/", requireAuth, controller.getAll);
router.get("/:id", requireAuth, controller.getById);
router.delete("/:id", requireAuth, controller.delete);

export default router;
