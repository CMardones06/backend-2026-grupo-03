// import { Especie } from '../schemas/entities/especie.entity';

// export class EspecieMapper {
//   static toResponse(especie: Especie) {
//     return {
//       id: especie.id,
//       nombre_comun: especie.nombre_comun,
//       nombre_cientifico: especie.nombre_cientifico,
//       origen: especie.origen,
//       descripcion: especie.descripcion ?? null,
//     };
//   }

//   static toDetailResponse(especie: Especie) {
//     return {
//       ...this.toResponse(especie),
//       plantas: especie.plantas ?? [],
//     };
//   }
// }
import { Especie } from '../schemas/entities/especie.entity';
import { EspecieDomain } from '../domain/especie.domain';

export class EspecieMapper {
  // 1. De TypeORM (Infraestructura) a Dominio puro
  static toDomain(orm: Especie): EspecieDomain {
    return new EspecieDomain(
      orm.id,
      orm.nombre_comun,
      orm.nombre_cientifico,
      orm.origen,
      orm.descripcion ?? null,
      orm.plantas ?? [],
    );
  }

  // 2. De Dominio puro a TypeORM (Infraestructura)
  static toPersistence(domain: EspecieDomain): Partial<Especie> {
    const entity: Partial<Especie> = {
      nombre_comun: domain.nombre_comun,
      nombre_cientifico: domain.nombre_cientifico,
      origen: domain.origen,
      descripcion: domain.descripcion ?? undefined,
    };
    if (domain.id !== null) {
      entity.id = domain.id;
    }
    return entity;
  }

  // 3. De Dominio puro a Respuesta HTTP (Presentación)
  static toResponse(especie: EspecieDomain) {
    return {
      id: especie.id,
      nombre_comun: especie.nombre_comun,
      nombre_cientifico: especie.nombre_cientifico,
      origen: especie.origen,
      descripcion: especie.descripcion ?? null,
    };
  }

  static toDetailResponse(especie: EspecieDomain) {
    return {
      ...this.toResponse(especie),
      plantas: especie.plantas ?? [],
    };
  }
}
