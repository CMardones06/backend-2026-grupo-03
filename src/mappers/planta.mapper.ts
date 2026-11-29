import { Planta } from '../schemas/entities/planta.entity';
import { PlantaDomain } from '../domain/planta.domain';

export class PlantaMapper {
  // 1. De TypeORM a Dominio puro
  static toDomain(orm: Planta): PlantaDomain {
    return new PlantaDomain(
      orm.id,
      orm.apodo,
      orm.ubicacion,
      orm.estado_salud,
      orm.fecha_adquisicion ?? null,
      orm.especie_id ?? orm.especie?.id ?? null,
      orm.usuario_id ?? orm.usuario?.id ?? null,
      orm.especie ?? null,
      orm.usuario ?? null,
      orm.riegos,
    );
  }

  // 2. De Dominio puro a TypeORM
  static toPersistence(domain: PlantaDomain): Partial<Planta> {
    const entity: Partial<Planta> = {
      apodo: domain.apodo,
      ubicacion: domain.ubicacion,
      estado_salud: domain.estado_salud,
      fecha_adquisicion: domain.fecha_adquisicion ?? undefined,
      especie_id: domain.especie_id ?? undefined,
      usuario_id: domain.usuario_id ?? undefined,
    };

    if (domain.id !== null) {
      entity.id = domain.id;
    }

    return entity;
  }

  // 3. De Dominio puro a Respuesta HTTP (sanitizando relaciones)
  static toResponse(planta: PlantaDomain) {
    return {
      id: planta.id,
      apodo: planta.apodo,
      ubicacion: planta.ubicacion,
      estado_salud: planta.estado_salud,
      fecha_adquisicion: planta.fecha_adquisicion ?? null,
      especie_id: planta.especie_id ?? planta.especie?.id ?? null,
      usuario_id: planta.usuario_id ?? planta.usuario?.id ?? null,
      especie: planta.especie ?? null,
      usuario: planta.usuario
        ? {
            id: planta.usuario.id,
            nombre: planta.usuario.nombre,
            email: planta.usuario.email,
          }
        : null,
      ...(planta.riegos !== undefined ? { riegos: planta.riegos } : {}),
    };
  }
}
