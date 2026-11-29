// src/security/jwt-auth.guard.ts
import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { TokenService } from './token.service';
import { UsuarioRepository } from '../repositories/usuario.repository';

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly tokenService: TokenService,
    private readonly usuarioRepository: UsuarioRepository,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();
    const authHeader: string | undefined = request.headers?.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new UnauthorizedException({
        code: 'MISSING_TOKEN',
        message: 'Se requiere token de autenticación Bearer',
      });
    }

    const token = authHeader.slice(7).trim();
    const payload = this.tokenService.verifyAccessToken(token);

    const usuario = await this.usuarioRepository.findById(payload.sub);
    if (!usuario || !usuario.activo || usuario.token_version !== payload.ver) {
      throw new UnauthorizedException({
        code: 'SESSION_REVOKED',
        message: 'La sesión ya no es válida, vuelva a iniciar sesión',
      });
    }

    request.user = {
      id: usuario.id,
      email: usuario.email,
      rol: usuario.rol,
    };

    return true;
  }
}
