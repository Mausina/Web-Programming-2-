import { Router } from "express";
import { UserController } from "../controllers/users";


const router = Router();
const controller = new UserController();

router.get("/", controller.getAll);
router.get("/:id", controller.getById);
router.delete("/:id", controller.delete);

export default router;
