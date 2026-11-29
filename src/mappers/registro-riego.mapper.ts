import { RegistroRiego } from '../schemas/entities/registro-riego.entity';
import { RegistroRiegoDomain } from '../domain/registro-riego.domain';

export class RegistroRiegoMapper {
  // TypeORM a Dominio puro
  static toDomain(orm: RegistroRiego): RegistroRiegoDomain {
    return new RegistroRiegoDomain(
      orm.id,
      orm.planta_id,
      orm.cantidad_ml,
      orm.fecha_riego instanceof Date
        ? orm.fecha_riego
        : new Date(orm.fecha_riego),
      orm.observaciones ?? null,
      orm.planta ?? null,
    );
  }

  // Dominio a TypeORM
  static toPersistence(domain: RegistroRiegoDomain): Partial<RegistroRiego> {
    const entity: Partial<RegistroRiego> = {
      planta_id: domain.planta_id,
      cantidad_ml: domain.cantidad_ml,
      fecha_riego: domain.fecha_riego,
      observaciones: domain.observaciones ?? undefined,
    };

    if (domain.id !== null) {
      entity.id = domain.id;
    }

    return entity;
  }

  // Dominio a Respuesta HTTP
  static toResponse(riego: RegistroRiegoDomain) {
    return {
      id: riego.id,
      planta_id: riego.planta_id,
      fecha_riego:
        riego.fecha_riego instanceof Date
          ? riego.fecha_riego.toISOString()
          : String(riego.fecha_riego),
      cantidad_ml: riego.cantidad_ml,
      observaciones: riego.observaciones ?? null,
      planta: riego.planta ?? null,
    };
  }
}
