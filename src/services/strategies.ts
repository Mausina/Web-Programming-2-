import { HydratedDocument } from "mongoose";
import { Strategy, IStrategy } from "../models/strategy";
import { Snipe } from "../models/snipe";

// the service layer talks to the database through the Mongoose model
export class StrategyService {
  // a user sees their own strategies plus the ones other people marked public
  async getAll(userId: string): Promise<IStrategy[]> {
    return await Strategy.find({ $or: [{ owner: userId }, { isPublic: true }] }).lean();
  }

  canSee(strategy: IStrategy, userId: string): boolean {
    return String(strategy.owner) === userId || strategy.isPublic;
  }

  async getById(id: string): Promise<IStrategy | null> {
    return await Strategy.findById(id).lean();
  }

  async create(data: Partial<IStrategy>, ownerId: string): Promise<HydratedDocument<IStrategy>> {
    const strategy = new Strategy({ ...data, owner: ownerId });
    return await strategy.save();
  }

  async update(id: string, data: Partial<IStrategy>): Promise<IStrategy | null> {
    return await Strategy.findByIdAndUpdate(id, data, { returnDocument: "after" }).lean();
  }

  async delete(id: string): Promise<IStrategy | null> {
    const strategy = await Strategy.findByIdAndDelete(id).lean();
    // deleting a strategy also removes its snipes
    if (strategy) {
      await Snipe.deleteMany({ strategy: id });
    }
    return strategy;
  }
}
