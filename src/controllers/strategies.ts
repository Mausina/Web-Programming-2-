import { Response } from "express";
import mongoose from "mongoose";
import { StrategyService } from "../services/strategies";
import {AuthRequest} from "../middleware/auth.middleware";

const strategyService = new StrategyService();

// the controller extracts data from the request, calls the service and builds the HTTP response
export class StrategyController {
  getAll = async (req: AuthRequest, res: Response): Promise<void> => {
    if (!req.user) {
      res.status(401).json({ message: "Unauthorized" });
      return;
    }
    try {
      const strategies = await strategyService.getAll(req.user.id);
      res.status(200).json(strategies);
    } catch (error) {
      console.log(error);
      res.status(500).json({ message: "Server error" });
    }
  };

  getById = async (req: AuthRequest, res: Response): Promise<void> => {
    const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      res.status(400).json({ message: "Invalid id" });
      return;
    }
    if (!req.user) {
      res.status(401).json({ message: "Unauthorized" });
      return;
    }
    try {
      const strategy = await strategyService.getById(id);
      // a private strategy of somebody else answers 404, so its existence is not revealed
      if (!strategy || !strategyService.canSee(strategy, req.user.id)) {
        res.status(404).json({ message: "Strategy not found" });
        return;
      }
      res.status(200).json(strategy);
    } catch (error) {
      console.log(error);
      res.status(500).json({ message: "Server error" });
    }
  };

  create = async (req: AuthRequest, res: Response): Promise<void> => {
    if (!req.user) {
        res.status(401).json({ message: "Unauthorized" });
        return;
      }
    try {
      // the body has already been validated by the validate middleware
       const strategy = await strategyService.create(req.body, req.user.id);
      res.status(201).json(strategy);
    } catch (error) {
      console.log(error);
      res.status(500).json({ message: "Server error" });
    }
  };

  update = async (req: AuthRequest, res: Response): Promise<void> => {
    const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      res.status(400).json({ message: "Invalid id" });
      return;
    }
    if (!req.user) {
        res.status(401).json({ message: "Unauthorized" });
        return;
      }
      const existing = await strategyService.getById(id);
      if (!existing) {
        res.status(404).json({ message: "Strategy not found" });
        return;
      }
      if (String(existing.owner) !== req.user.id) {
        res.status(403).json({ message: "You can only change your own strategies" });
        return;
      }
    try {
      const strategy = await strategyService.update(id, req.body);
      if (!strategy) {
        res.status(404).json({ message: "Strategy not found" });
        return;
      }
      res.status(200).json(strategy);
    } catch (error) {
      console.log(error);
      res.status(500).json({ message: "Server error" });
    }
  };

  delete = async (req: AuthRequest, res: Response): Promise<void> => {
    const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      res.status(400).json({ message: "Invalid id" });
      return;
    }
    if (!req.user) {
        res.status(401).json({ message: "Unauthorized" });
        return;
      }
      const existing = await strategyService.getById(id);
      if (!existing) {
        res.status(404).json({ message: "Strategy not found" });
        return;
      }
      if (String(existing.owner) !== req.user.id) {
        res.status(403).json({ message: "You can only delete your own strategies" });
        return;
      }
    try {
      const strategy = await strategyService.delete(id);
      if (!strategy) {
        res.status(404).json({ message: "Strategy not found" });
        return;
      }
      res.status(200).json({ message: "Strategy deleted" });
    } catch (error) {
      console.log(error);
      res.status(500).json({ message: "Server error" });
    }
  };
}
