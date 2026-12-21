import { Entity } from '@/shared/domain/Entity';
import type { UserId } from '@/shared/domain/UserId';
import type { Username } from './Username';

export class User extends Entity<UserId> {
  private constructor(
    id: UserId,
    readonly username: string,
    private _passwordHash: string,
    readonly createdAt: Date,
  ) {
    super(id);
  }

  static register(props: { id: UserId; username: Username; passwordHash: string; now: Date }) {
    return new User(props.id, props.username.value, props.passwordHash, props.now);
  }

  static restore(props: { id: UserId; username: string; passwordHash: string; createdAt: Date }) {
    return new User(props.id, props.username, props.passwordHash, props.createdAt);
  }

  get passwordHash(): string {
    return this._passwordHash;
  }

  changePasswordHash(hash: string) {
    this._passwordHash = hash;
  }
}
