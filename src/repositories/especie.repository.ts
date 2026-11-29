// import { Injectable } from '@nestjs/common';
// import { InjectRepository } from '@nestjs/typeorm';
// import { Repository } from 'typeorm';
// import { Especie } from '../schemas/entities/especie.entity';

// @Injectable()
// export class EspecieRepository {
//   constructor(
//     @InjectRepository(Especie)
//     private readonly ormRepo: Repository<Especie>,
//   ) {}

//   create(datos: Partial<Especie>): Promise<Especie> {
//     const nueva = this.ormRepo.create(datos);
//     return this.ormRepo.save(nueva);
//   }

//   findAndCountPaginated(skip: number, take: number): Promise<[Especie[], number]> {
//     return this.ormRepo.findAndCount({
//       take,
//       skip,
//       relations: { plantas: true },
//     });
//   }

//   findByIdWithRelations(id: number): Promise<Especie | null> {
//     return this.ormRepo.findOne({
//       where: { id },
//       relations: { plantas: true },
//     });
//   }

//   findById(id: number): Promise<Especie | null> {
//     return this.ormRepo.findOneBy({ id });
//   }

//   update(especie: Especie, cambios: Partial<Especie>): Promise<Especie> {
//     this.ormRepo.merge(especie, cambios);
//     return this.ormRepo.save(especie);
//   }

//   async remove(especie: Especie): Promise<void> {
//     await this.ormRepo.remove(especie);
//   }
// }
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Especie } from '../schemas/entities/especie.entity';
import { EspecieDomain } from '../domain/especie.domain';
import { EspecieMapper } from '../mappers/especie.mapper';

@Injectable()
export class EspecieRepository {
  constructor(
    @InjectRepository(Especie)
    private readonly ormRepo: Repository<Especie>,
  ) {}

  async save(especieDomain: EspecieDomain): Promise<EspecieDomain> {
    const ormData = EspecieMapper.toPersistence(especieDomain);
    const guardada = await this.ormRepo.save(ormData);
    return EspecieMapper.toDomain(guardada);
  }

  async findAndCountPaginated(
    skip: number,
    take: number,
  ): Promise<[EspecieDomain[], number]> {
    const [entities, total] = await this.ormRepo.findAndCount({
      take,
      skip,
      relations: { plantas: true },
    });
    return [entities.map((e) => EspecieMapper.toDomain(e)), total];
  }

  async findById(id: number): Promise<EspecieDomain | null> {
    const entity = await this.ormRepo.findOneBy({ id });
    return entity ? EspecieMapper.toDomain(entity) : null;
  }

  async findByIdWithRelations(id: number): Promise<EspecieDomain | null> {
    const entity = await this.ormRepo.findOne({
      where: { id },
      relations: { plantas: true },
    });
    return entity ? EspecieMapper.toDomain(entity) : null;
  }

  async remove(especieDomain: EspecieDomain): Promise<void> {
    if (especieDomain.id !== null) {
      await this.ormRepo.delete(especieDomain.id);
    }
  }
}
