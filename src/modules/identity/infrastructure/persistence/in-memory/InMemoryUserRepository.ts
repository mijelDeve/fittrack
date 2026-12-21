import type { UserId } from '@/shared/domain/UserId';
import type { User } from '../../../domain/User';
import type { UserRepository } from '../../../application/ports/UserRepository';

export class InMemoryUserRepository implements UserRepository {
  readonly items = new Map<string, User>();
  async count() {
    return this.items.size;
  }
  async findById(id: UserId) {
    return this.items.get(id) ?? null;
  }
  async findByUsername(username: string) {
    return [...this.items.values()].find((u) => u.username === username) ?? null;
  }
  async save(user: User) {
    this.items.set(user.id, user);
  }
}
