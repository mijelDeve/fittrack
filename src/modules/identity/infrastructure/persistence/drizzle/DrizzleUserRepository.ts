import { count, eq } from 'drizzle-orm';
import type { Database } from '@/shared/infrastructure/database/client';
import { users } from '@/shared/infrastructure/database/schema';
import { UserId } from '@/shared/domain/UserId';
import { User } from '../../../domain/User';
import type { UserRepository } from '../../../application/ports/UserRepository';

type Row = typeof users.$inferSelect;
const toDomain = (r: Row) =>
  User.restore({ id: UserId.from(r.id), username: r.username, passwordHash: r.passwordHash, createdAt: r.createdAt });

export class DrizzleUserRepository implements UserRepository {
  constructor(private readonly db: Database) {}

  async count(): Promise<number> {
    const [row] = await this.db.select({ n: count() }).from(users);
    return row?.n ?? 0;
  }

  async findById(id: UserId): Promise<User | null> {
    const [row] = await this.db.select().from(users).where(eq(users.id, id));
    return row ? toDomain(row) : null;
  }

  async findByUsername(username: string): Promise<User | null> {
    const [row] = await this.db.select().from(users).where(eq(users.username, username));
    return row ? toDomain(row) : null;
  }

  async save(user: User): Promise<void> {
    await this.db
      .insert(users)
      .values({ id: user.id, username: user.username, passwordHash: user.passwordHash, createdAt: user.createdAt })
      .onConflictDoUpdate({ target: users.id, set: { passwordHash: user.passwordHash } });
  }
}
