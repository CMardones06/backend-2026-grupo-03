import { Usuario } from '../schemas/entities/usuario.entity';
import { UsuarioDomain } from '../domain/usuario.domain';

export class UsuarioMapper {
  // TypeORM a Dominio puro
  static toDomain(orm: Usuario): UsuarioDomain {
    return new UsuarioDomain(
      orm.id,
      orm.nombre,
      orm.email,
      orm.rol,
      orm.activo,
      orm.password_hash ?? null,
      orm.token_version ?? 1,
      orm.plantas ?? [],
    );
  }

  // Dominio a TypeORM
  static toPersistence(domain: UsuarioDomain): Partial<Usuario> {
    const entity: Partial<Usuario> = {
      nombre: domain.nombre,
      email: domain.email.trim().toLowerCase(),
      rol: domain.rol,
      activo: domain.activo,
      password_hash: domain.password_hash ?? undefined,
      token_version: domain.token_version,
    };

    if (domain.id !== null) {
      entity.id = domain.id;
    }

    return entity;
  }

  // Dominio a Respuesta HTTP
  static toResponse(usuario: UsuarioDomain) {
    return {
      id: usuario.id,
      nombre: usuario.nombre,
      email: usuario.email,
      rol: usuario.rol,
      activo: usuario.activo,
    };
  }

  static toDetailResponse(usuario: UsuarioDomain) {
    return {
      ...this.toResponse(usuario),
      plantas: usuario.plantas ?? [],
    };
  }
}
