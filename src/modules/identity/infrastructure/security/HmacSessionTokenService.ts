import { createHmac, randomBytes } from 'node:crypto';
import type { SessionTokenService } from '../../application/ports/SessionTokenService';

/** Token aleatorio de 256 bits; en la base de datos solo se guarda su HMAC con SESSION_SECRET. */
export class HmacSessionTokenService implements SessionTokenService {
  constructor(private readonly secret: string) {}

  generate(): string {
    return randomBytes(32).toString('base64url');
  }

  hash(token: string): string {
    return createHmac('sha256', this.secret).update(token).digest('hex');
  }
}
