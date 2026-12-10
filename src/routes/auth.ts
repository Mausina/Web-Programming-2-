import {Router} from "express";
import {AuthController} from "../controllers/auth";
import {validate} from "../middleware/validate.middleware";
import {registerZSchema, loginZSchema} from "../models/user";
import {requireAuth} from "../middleware/auth.middleware";

const router = Router();
const controller = new AuthController();

router.post("/register", validate(registerZSchema), controller.register);
router.post("/login", validate(loginZSchema), controller.login);
router.post("/refresh", controller.refresh);
router.post("/logout", controller.logout);
router.get("/me", requireAuth, controller.me);

export default router;