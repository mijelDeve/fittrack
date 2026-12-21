import type { UserId } from '@/shared/domain/UserId';
import type { User } from '../../domain/User';

export interface UserRepository {
  count(): Promise<number>;
  findById(id: UserId): Promise<User | null>;
  findByUsername(username: string): Promise<User | null>;
  save(user: User): Promise<void>;
}
