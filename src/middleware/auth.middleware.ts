import {Request, Response, NextFunction} from 'express';
import {verifyAccessToken } from '../services/token';


export interface AuthRequest extends Request {
  user?: { id: string; username: string };
}

export function requireAuth(req: AuthRequest, res: Response, next: NextFunction): void {
    const header = req.headers.authorization;
    if (!header || !header.startsWith('Bearer ')) {
        res.status(401).json({ message: 'No token provided' });
        return;
    }
    const token = header.split(' ')[1];
    const payload = verifyAccessToken(token);
    if (!payload) {
        res.status(401).json({ message: 'Invalid token' });
        return;
    }
    req.user = { id: payload.sub, username: payload.username };
    next();
}