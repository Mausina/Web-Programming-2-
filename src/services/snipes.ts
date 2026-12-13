import { HydratedDocument } from "mongoose";
import { Snipe, ISnipe } from "../models/snipe";
import { Strategy } from "../models/strategy";

export class SnipeService {
  // a snipe is visible when its strategy is: the user's own, or public
  private visibleStrategies(userId: string) {
    return Strategy.find({ $or: [{ owner: userId }, { isPublic: true }] }).select("_id").lean();
  }

  async getAll(userId: string): Promise<ISnipe[]> {
    const visible = await this.visibleStrategies(userId);
    // include the name of the strategy each snipe belongs to
    return await Snipe.find({ strategy: { $in: visible.map((s) => s._id) } })
      .populate("strategy", "name")
      .lean();
  }

  async getById(id: string): Promise<ISnipe | null> {
    return await Snipe.findById(id).populate("strategy", "name").lean();
  }

  async isVisible(snipeId: string, userId: string): Promise<boolean> {
    const snipe = await Snipe.findById(snipeId).lean();
    if (!snipe) {
      return false;
    }
    const strategy = await Strategy.findById(snipe.strategy).lean();
    return strategy !== null && (String(strategy.owner) === userId || strategy.isPublic);
  }

  // returns null when the strategy does not exist, otherwise the id of its owner
  async strategyOwner(id: string): Promise<string | null> {
    const strategy = await Strategy.findById(id).lean();
    return strategy ? String(strategy.owner) : null;
  }

  // a snipe has no owner of its own: it belongs to whoever owns its strategy
  async ownerOf(snipeId: string): Promise<string | null> {
    const snipe = await Snipe.findById(snipeId).lean();
    if (!snipe) {
      return null;
    }
    return await this.strategyOwner(String(snipe.strategy));
  }

  async create(data: ISnipe): Promise<HydratedDocument<ISnipe>> {
    const snipe = new Snipe(data);
    return await snipe.save();
  }

  async update(id: string, data: Partial<ISnipe>): Promise<ISnipe | null> {
    return await Snipe.findByIdAndUpdate(id, data, { returnDocument: "after" }).lean();
  }

  async delete(id: string): Promise<ISnipe | null> {
    return await Snipe.findByIdAndDelete(id).lean();
  }
}
