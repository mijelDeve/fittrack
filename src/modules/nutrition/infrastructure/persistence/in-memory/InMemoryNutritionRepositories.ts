import type { DateOnly } from '@/shared/domain/DateOnly';
import type { UserId } from '@/shared/domain/UserId';
import type { Food } from '../../../domain/Food';
import type { FoodLogEntry } from '../../../domain/FoodLogEntry';
import type { NutritionGoals } from '../../../domain/NutritionGoals';
import type { FoodLogRepository } from '../../../application/ports/FoodLogRepository';
import type { FoodRepository } from '../../../application/ports/FoodRepository';
import type { NutritionGoalsRepository } from '../../../application/ports/NutritionGoalsRepository';

export class InMemoryFoodRepository implements FoodRepository {
  readonly items = new Map<string, Food>();
  async list(userId: UserId) {
    return [...this.items.values()].filter((f) => f.userId === userId);
  }
  async findById(userId: UserId, id: string) {
    const f = this.items.get(id);
    return f && f.userId === userId ? f : null;
  }
  async save(food: Food) {
    const existing = this.items.get(food.id);
    if (existing && existing.userId !== food.userId) throw new Error('otro usuario');
    this.items.set(food.id, food);
  }
  async saveMany(list: readonly Food[]) {
    for (const f of list) await this.save(f);
  }
  async delete(userId: UserId, id: string) {
    if (!(await this.findById(userId, id))) return false;
    return this.items.delete(id);
  }
}

export class InMemoryFoodLogRepository implements FoodLogRepository {
  readonly items = new Map<string, FoodLogEntry>();
  async listByDate(userId: UserId, date: DateOnly) {
    return [...this.items.values()].filter((e) => e.userId === userId && e.date.equals(date));
  }
  async findById(userId: UserId, id: string) {
    const e = this.items.get(id);
    return e && e.userId === userId ? e : null;
  }
  async save(entry: FoodLogEntry) {
    const existing = this.items.get(entry.id);
    if (existing && existing.userId !== entry.userId) throw new Error('otro usuario');
    this.items.set(entry.id, entry);
  }
  async saveMany(entries: readonly FoodLogEntry[]) {
    for (const e of entries) await this.save(e);
  }
  async delete(userId: UserId, id: string) {
    if (!(await this.findById(userId, id))) return false;
    return this.items.delete(id);
  }
  async foodUsage(userId: UserId) {
    const usage = new Map<string, number>();
    for (const e of this.items.values()) {
      if (e.userId === userId && e.foodId) usage.set(e.foodId, (usage.get(e.foodId) ?? 0) + 1);
    }
    return usage;
  }
}

export class InMemoryNutritionGoalsRepository implements NutritionGoalsRepository {
  readonly items = new Map<string, NutritionGoals>();
  async get(userId: UserId) {
    return this.items.get(userId) ?? null;
  }
  async save(userId: UserId, goals: NutritionGoals) {
    this.items.set(userId, goals);
  }
}
