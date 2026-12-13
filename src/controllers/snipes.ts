import { Response } from "express";
import mongoose from "mongoose";
import { SnipeService } from "../services/snipes";
import { AuthRequest } from "../middleware/auth.middleware";

const snipeService = new SnipeService();

export class SnipeController {
  getAll = async (req: AuthRequest, res: Response): Promise<void> => {
    if (!req.user) {
      res.status(401).json({ message: "Unauthorized" });
      return;
    }
    try {
      const snipes = await snipeService.getAll(req.user.id);
      res.status(200).json(snipes);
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
      const snipe = await snipeService.getById(id);
      // a snipe under somebody else's private strategy answers 404, like the strategy itself
      if (!snipe || !(await snipeService.isVisible(id, req.user.id))) {
        res.status(404).json({ message: "Snipe not found" });
        return;
      }
      res.status(200).json(snipe);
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
    // the body is validated by middleware, but the referenced strategy must also exist
    const owner = await snipeService.strategyOwner(req.body.strategy);
    if (!owner) {
      res.status(400).json({ message: "Strategy does not exist" });
      return;
    }
    if (owner !== req.user.id) {
      res.status(403).json({ message: "You can only add snipes to your own strategies" });
      return;
    }
    try {
      const snipe = await snipeService.create(req.body);
      res.status(201).json(snipe);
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
    const existingOwner = await snipeService.ownerOf(id);
    if (!existingOwner) {
      res.status(404).json({ message: "Snipe not found" });
      return;
    }
    if (existingOwner !== req.user.id) {
      res.status(403).json({ message: "You can only change your own snipes" });
      return;
    }
    const targetOwner = await snipeService.strategyOwner(req.body.strategy);
    if (!targetOwner) {
      res.status(400).json({ message: "Strategy does not exist" });
      return;
    }
    if (targetOwner !== req.user.id) {
      res.status(403).json({ message: "You can only use your own strategies" });
      return;
    }
    try {
      const snipe = await snipeService.update(id, req.body);
      if (!snipe) {
        res.status(404).json({ message: "Snipe not found" });
        return;
      }
      res.status(200).json(snipe);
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
    const owner = await snipeService.ownerOf(id);
    if (!owner) {
      res.status(404).json({ message: "Snipe not found" });
      return;
    }
    if (owner !== req.user.id) {
      res.status(403).json({ message: "You can only delete your own snipes" });
      return;
    }
    try {
      const snipe = await snipeService.delete(id);
      if (!snipe) {
        res.status(404).json({ message: "Snipe not found" });
        return;
      }
      res.status(200).json({ message: "Snipe deleted" });
    } catch (error) {
      console.log(error);
      res.status(500).json({ message: "Server error" });
    }
  };
}
