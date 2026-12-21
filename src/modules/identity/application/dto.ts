export interface SessionUserDto {
  userId: string;
  username: string;
}

export interface AuthSessionDto {
  token: string;
  expiresAt: Date;
}

export interface SetupStatusDto {
  needsSetup: boolean;
  registrationOpen: boolean;
}

export { PASSWORD_MIN_LENGTH } from '../domain/PasswordPolicy';
