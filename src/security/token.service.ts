import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService, JwtSignOptions } from '@nestjs/jwt';
import { randomUUID } from 'crypto';

export interface AccessTokenPayload {
  sub: number;
  email: string;
  rol: string;
  ver: number;
  type: 'access';
}

export interface RecoveryTokenPayload {
  sub: number;
  jti: string;
  type: 'recovery';
}

@Injectable()
export class TokenService {
  private readonly secret: string;
  private readonly accessExpiresIn: JwtSignOptions['expiresIn'];
  private readonly recoveryExpiresIn: JwtSignOptions['expiresIn'];

  constructor(private readonly jwtService: JwtService) {
    this.secret =
      process.env.JWT_SECRET || 'dev-secret-cambiar-en-env-min-32-chars';
    this.accessExpiresIn = (process.env.JWT_ACCESS_EXPIRES ||
      '15m') as JwtSignOptions['expiresIn'];
    this.recoveryExpiresIn = (process.env.JWT_RECOVERY_EXPIRES ||
      '15m') as JwtSignOptions['expiresIn'];
  }

  signAccessToken(user: {
    id: number;
    email: string;
    rol: string;
    token_version: number;
  }): string {
    const payload: AccessTokenPayload = {
      sub: user.id,
      email: user.email,
      rol: user.rol,
      ver: user.token_version,
      type: 'access',
    };

    return this.jwtService.sign(payload, {
      secret: this.secret,
      algorithm: 'HS256',
      expiresIn: this.accessExpiresIn,
    });
  }

  verifyAccessToken(token: string): AccessTokenPayload {
    try {
      const payload = this.jwtService.verify<AccessTokenPayload>(token, {
        secret: this.secret,
        algorithms: ['HS256'],
      });

      if (
        payload.type !== 'access' ||
        !payload.sub ||
        typeof payload.ver !== 'number'
      ) {
        throw new UnauthorizedException({
          code: 'INVALID_TOKEN_PURPOSE',
          message: 'Token inválido o propósito incorrecto',
        });
      }

      return payload;
    } catch {
      throw new UnauthorizedException({
        code: 'INVALID_OR_EXPIRED_TOKEN',
        message: 'Token de acceso inválido o expirado',
      });
    }
  }

  signRecoveryToken(userId: number): {
    token: string;
    jti: string;
    expiresAt: Date;
  } {
    const jti = randomUUID();
    const payload: RecoveryTokenPayload = {
      sub: userId,
      jti,
      type: 'recovery',
    };

    const token = this.jwtService.sign(payload, {
      secret: this.secret,
      algorithm: 'HS256',
      expiresIn: this.recoveryExpiresIn,
    });

    const decoded = this.jwtService.decode(token) as { exp: number };
    const expiresAt = new Date(decoded.exp * 1000);

    return { token, jti, expiresAt };
  }

  verifyRecoveryToken(token: string): RecoveryTokenPayload {
    try {
      const payload = this.jwtService.verify<RecoveryTokenPayload>(token, {
        secret: this.secret,
        algorithms: ['HS256'],
      });

      if (payload.type !== 'recovery' || !payload.sub || !payload.jti) {
        throw new UnauthorizedException({
          code: 'INVALID_RECOVERY_TOKEN',
          message: 'Token de recuperación inválido o de propósito incorrecto',
        });
      }

      return payload;
    } catch {
      throw new UnauthorizedException({
        code: 'INVALID_OR_EXPIRED_RECOVERY_TOKEN',
        message: 'Token de recuperación inválido o expirado',
      });
    }
  }
}
