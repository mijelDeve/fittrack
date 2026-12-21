import { beforeEach, describe, expect, it, vi } from 'vitest';
import { FixedClock } from '@/shared/infrastructure/testing/FixedClock';
import { SequentialIdGenerator } from '@/shared/infrastructure/testing/SequentialIdGenerator';
import type { UserId } from '@/shared/domain/UserId';
import { InMemorySessionRepository } from '../../infrastructure/persistence/in-memory/InMemorySessionRepository';
import { InMemoryUserRepository } from '../../infrastructure/persistence/in-memory/InMemoryUserRepository';
import { HmacSessionTokenService } from '../../infrastructure/security/HmacSessionTokenService';
import { InMemoryLoginRateLimiter } from '../../infrastructure/security/InMemoryLoginRateLimiter';
import { ScryptPasswordHasher } from '../../infrastructure/security/ScryptPasswordHasher';
import { ChangePassword, GetSessionUser, GetSetupStatus, Login, Logout, RegisterUser } from '.';

function setup(allowRegistration = false) {
  const clock = new FixedClock();
  const users = new InMemoryUserRepository();
  const sessions = new InMemorySessionRepository();
  const hasher = new ScryptPasswordHasher({ N: 2 ** 10, r: 8, p: 1 });
  const tokens = new HmacSessionTokenService('x'.repeat(32));
  const onboarded: UserId[] = [];
  const onboarding = { onUserRegistered: async (id: UserId) => void onboarded.push(id) };
  const ids = new SequentialIdGenerator();
  const rateLimiter = new InMemoryLoginRateLimiter(clock, 3, 60_000);
  return {
    clock,
    users,
    sessions,
    onboarded,
    status: new GetSetupStatus({ users, allowRegistration }),
    register: new RegisterUser({
      users,
      sessions,
      hasher,
      tokens,
      onboarding,
      ids,
      clock,
      allowRegistration,
    }),
    login: new Login({ users, sessions, hasher, tokens, rateLimiter, clock }),
    logout: new Logout({ sessions, tokens }),
    sessionUser: new GetSessionUser({ users, sessions, tokens, clock }),
    changePassword: new ChangePassword({ users, sessions, hasher, tokens, clock }),
  };
}

describe('identity', () => {
  let s: ReturnType<typeof setup>;
  beforeEach(() => {
    s = setup();
  });

  it('el primer usuario puede registrarse y queda con sesión y datos iniciales', async () => {
    expect(await s.status.execute()).toEqual({ needsSetup: true, registrationOpen: true });
    const r = await s.register.execute({ username: '  Ana ', password: 'secreto123' });
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    const user = await s.sessionUser.execute(r.value.token);
    expect(user?.username).toBe('ana');
    expect(s.onboarded).toHaveLength(1);
    expect(await s.status.execute()).toEqual({ needsSetup: false, registrationOpen: false });
  });

  it('cierra el registro después del primer usuario salvo ALLOW_REGISTRATION', async () => {
    await s.register.execute({ username: 'ana', password: 'secreto123' });
    const second = await s.register.execute({ username: 'luis', password: 'secreto123' });
    expect(second.ok).toBe(false);
    if (!second.ok) expect(second.error.code).toBe('FORBIDDEN');

    const open = setup(true);
    await open.register.execute({ username: 'ana', password: 'secreto123' });
    expect((await open.register.execute({ username: 'luis', password: 'secreto123' })).ok).toBe(
      true,
    );
    const dup = await open.register.execute({ username: 'ANA', password: 'secreto123' });
    expect(dup.ok).toBe(false);
    if (!dup.ok) expect(dup.error.code).toBe('CONFLICT');
  });

  it('exige contraseñas de al menos 8 caracteres', async () => {
    const r = await s.register.execute({ username: 'ana', password: 'corta' });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error.field).toBe('password');
  });

  it('inicia sesión con credenciales correctas y falla con incorrectas', async () => {
    await s.register.execute({ username: 'ana', password: 'secreto123' });
    expect(
      (await s.login.execute({ username: 'ANA', password: 'secreto123', clientKey: 'ip' })).ok,
    ).toBe(true);
    const bad = await s.login.execute({ username: 'ana', password: 'otra-cosa', clientKey: 'ip' });
    expect(bad.ok).toBe(false);
    if (!bad.ok) expect(bad.error.code).toBe('UNAUTHORIZED');
  });

  it('limita los intentos de login por IP', async () => {
    await s.register.execute({ username: 'ana', password: 'secreto123' });
    for (let i = 0; i < 3; i++)
      await s.login.execute({ username: 'ana', password: 'mal', clientKey: 'ip1' });
    const blocked = await s.login.execute({
      username: 'ana',
      password: 'secreto123',
      clientKey: 'ip1',
    });
    expect(blocked.ok).toBe(false);
    if (!blocked.ok) expect(blocked.error.code).toBe('RATE_LIMITED');
    expect(
      (await s.login.execute({ username: 'ana', password: 'secreto123', clientKey: 'ip2' })).ok,
    ).toBe(true);
    s.clock.advance(61_000);
    expect(
      (await s.login.execute({ username: 'ana', password: 'secreto123', clientKey: 'ip1' })).ok,
    ).toBe(true);
  });

  it('cerrar sesión invalida el token y las sesiones caducan', async () => {
    const r = await s.register.execute({ username: 'ana', password: 'secreto123' });
    if (!r.ok) throw new Error();
    await s.logout.execute(r.value.token);
    expect(await s.sessionUser.execute(r.value.token)).toBeNull();

    const l = await s.login.execute({ username: 'ana', password: 'secreto123', clientKey: 'ip' });
    if (!l.ok) throw new Error();
    s.clock.advance(31 * 24 * 3600 * 1000);
    expect(await s.sessionUser.execute(l.value.token)).toBeNull();
  });

  it('cambiar la contraseña cierra las demás sesiones', async () => {
    const r = await s.register.execute({ username: 'ana', password: 'secreto123' });
    if (!r.ok) throw new Error();
    const user = await s.sessionUser.execute(r.value.token);
    const wrong = await s.changePassword.execute({
      userId: user!.userId as UserId,
      currentPassword: 'nope',
      newPassword: 'nueva-clave-1',
    });
    expect(wrong.ok).toBe(false);
    const changed = await s.changePassword.execute({
      userId: user!.userId as UserId,
      currentPassword: 'secreto123',
      newPassword: 'nueva-clave-1',
    });
    expect(changed.ok).toBe(true);
    expect(await s.sessionUser.execute(r.value.token)).toBeNull();
    expect(
      (await s.login.execute({ username: 'ana', password: 'nueva-clave-1', clientKey: 'x' })).ok,
    ).toBe(true);
  });

  it('un usuario inexistente también pasa por la verificación del hash (sin pistas por tiempo)', async () => {
    const verify = vi.spyOn(ScryptPasswordHasher.prototype, 'verify');
    const r = await s.login.execute({
      username: 'nadie',
      password: 'loquesea-123',
      clientKey: 'y',
    });
    expect(r).toMatchObject({ ok: false, error: { code: 'UNAUTHORIZED' } });
    expect(verify).toHaveBeenCalledTimes(1);
    verify.mockRestore();
  });
});
