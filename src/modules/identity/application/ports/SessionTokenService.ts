/** Genera el token opaco de la cookie y el hash que se guarda en la base de datos. */
export interface SessionTokenService {
  generate(): string;
  hash(token: string): string;
}
