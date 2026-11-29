import { Injectable } from '@nestjs/common';
import * as argon2 from 'argon2';
import { createHash, randomBytes } from 'crypto';

// Usa Argon2id para contraseñas, y SHA-256 para tokens opacos
@Injectable()
export class PasswordHasher {
  async hashPassword(plainPassword: string): Promise<string> {
    return argon2.hash(plainPassword, { type: argon2.argon2id });
  }

  async verifyPassword(hash: string, plainPassword: string): Promise<boolean> {
    if (!hash) return false;
    try {
      return await argon2.verify(hash, plainPassword);
    } catch {
      return false;
    }
  }

  generateOpaqueToken(): string {
    return randomBytes(48).toString('hex');
  }

  hashToken(token: string): string {
    return createHash('sha256').update(token).digest('hex');
  }
}
