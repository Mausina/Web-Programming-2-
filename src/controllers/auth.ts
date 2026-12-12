import { Request, Response } from "express";
import { env } from "../config/env";
import { UserService } from "../services/users";
import { signAccessToken, signRefreshToken, verifyRefreshToken } from "../services/token";
import { AuthRequest } from "../middleware/auth.middleware";

const userService = new UserService();

const REFRESH_COOKIE = "refreshToken";
const REFRESH_COOKIE_MAX_AGE = 7 * 24 * 60 * 60 * 1000; // 7 days in milliseconds

export class AuthController {
    register = async (req: Request, res: Response): Promise<void> => {
    try {
      const exists = await userService.existsByEmailOrUsername(req.body.email, req.body.username);
      if (exists) {
        res.status(409).json({ message: "Email or username already in use" });
        return;
      }
      const user = await userService.register(req.body);
      res.status(201).json(user);
    } catch (error) {
      console.log(error);
      res.status(500).json({ message: "Server error" });
    }
  };
  login = async (req: Request, res: Response): Promise<void> => {
    try {
      const user = await userService.verifyLogin(req.body.email, req.body.password);
      if (!user) {
        res.status(401).json({ message: "Invalid email or password" });
        return;
      }
        const id =  String(user._id);
        const accessToken = signAccessToken(id, user.username);
        const refreshToken = signRefreshToken(id, user.username);

     res.cookie(REFRESH_COOKIE, refreshToken, {
        httpOnly: true,
        sameSite: "lax",
        secure: env.nodeEnv === "production",
        maxAge: REFRESH_COOKIE_MAX_AGE,
      });

      res.status(200).json({ accessToken, user: { id, username: user.username, email: user.email } });

    } catch (error) {
      console.log(error);
      res.status(500).json({ message: "Server error" });
    }
    };
    refresh = async (req: Request, res: Response): Promise<void> => {
     const token = req.cookies[REFRESH_COOKIE];
     if (!token) {
        res.status(401).json({ message: "No refresh token provided" });
        return;
      }
     const payload = verifyRefreshToken(token);
     if (!payload) {
        res.status(401).json({ message: "Invalid refresh token" });
        return;
      }
      const accessToken = signAccessToken(payload.sub, payload.username);
      const refreshToken = signRefreshToken(payload.sub, payload.username); 

      res.cookie(REFRESH_COOKIE, refreshToken, {
        httpOnly: true,
        sameSite: "lax",
        secure: env.nodeEnv === "production",
        maxAge: REFRESH_COOKIE_MAX_AGE,
      });
      res.status(200).json({
        accessToken,
        user: { id: payload.sub, username: payload.username },
      });
    };
    logout = async (_req: AuthRequest, res: Response): Promise<void> => {
    res.clearCookie(REFRESH_COOKIE);
    res.status(200).json({ message: "Logged out successfully" });
    }
    me = async (req: AuthRequest, res: Response): Promise<void> => {
        res.status(200).json({ user: req.user });
    }
}