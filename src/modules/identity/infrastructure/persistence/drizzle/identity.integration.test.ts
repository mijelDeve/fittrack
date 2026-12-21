import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { UserId } from '@/shared/domain/UserId';
import { closeTestDb, getTestDb, resetTestDb } from '@/shared/infrastructure/testing/database';
import { Session } from '../../../domain/Session';
import { User } from '../../../domain/User';
import { Username } from '../../../domain/Username';
import { DrizzleSessionRepository } from './DrizzleSessionRepository';
import { DrizzleUserRepository } from './DrizzleUserRepository';

const id = (n: number) => UserId.from(`00000000-0000-4000-8000-${String(n).padStart(12, '0')}`);
const username = (v: string) => {
  const r = Username.create(v);
  if (!r.ok) throw new Error();
  return r.value;
};

describe('Drizzle identity repositories', () => {
  const users = new DrizzleUserRepository(getTestDb());
  const sessions = new DrizzleSessionRepository(getTestDb());

  beforeEach(resetTestDb);
  afterAll(closeTestDb);

  it('guarda, busca y actualiza usuarios', async () => {
    const user = User.register({ id: id(1), username: username('ana'), passwordHash: 'h1', now: new Date() });
    await users.save(user);
    expect(await users.count()).toBe(1);
    expect((await users.findByUsername('ana'))?.id).toBe(id(1));
    user.changePasswordHash('h2');
    await users.save(user);
    expect((await users.findById(id(1)))?.passwordHash).toBe('h2');
    expect(await users.findByUsername('nadie')).toBeNull();
  });

  it('gestiona sesiones por usuario', async () => {
    await users.save(User.register({ id: id(1), username: username('ana'), passwordHash: 'h', now: new Date() }));
    await users.save(User.register({ id: id(2), username: username('luis'), passwordHash: 'h', now: new Date() }));
    await sessions.save(Session.start('a', id(1), new Date()));
    await sessions.save(Session.start('b', id(1), new Date()));
    await sessions.save(Session.start('c', id(2), new Date()));
    expect((await sessions.findByTokenHash('a'))?.userId).toBe(id(1));
    await sessions.deleteAllForUser(id(1));
    expect(await sessions.findByTokenHash('a')).toBeNull();
    expect(await sessions.findByTokenHash('b')).toBeNull();
    expect(await sessions.findByTokenHash('c')).not.toBeNull();
  });
});
