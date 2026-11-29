import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { RegistroRiego } from '../schemas/entities/registro-riego.entity';
import { RegistroRiegoDomain } from '../domain/registro-riego.domain';
import { RegistroRiegoMapper } from '../mappers/registro-riego.mapper';

@Injectable()
export class RegistroRiegoRepository {
  constructor(
    @InjectRepository(RegistroRiego)
    private readonly ormRepo: Repository<RegistroRiego>,
  ) {}

  async save(riegoDomain: RegistroRiegoDomain): Promise<RegistroRiegoDomain> {
    const ormData = RegistroRiegoMapper.toPersistence(riegoDomain);
    const guardado = await this.ormRepo.save(ormData);
    const completo = await this.findByIdWithRelations(guardado.id);
    return completo ?? RegistroRiegoMapper.toDomain(guardado);
  }

  async findAndCountPaginated(
    skip: number,
    take: number,
  ): Promise<[RegistroRiegoDomain[], number]> {
    const [entities, total] = await this.ormRepo.findAndCount({
      take,
      skip,
      relations: { planta: true },
    });
    return [entities.map((r) => RegistroRiegoMapper.toDomain(r)), total];
  }

  async findByIdWithRelations(id: number): Promise<RegistroRiegoDomain | null> {
    const entity = await this.ormRepo.findOne({
      where: { id },
      relations: { planta: true },
    });
    return entity ? RegistroRiegoMapper.toDomain(entity) : null;
  }

  async remove(riegoDomain: RegistroRiegoDomain): Promise<void> {
    if (riegoDomain.id !== null) {
      await this.ormRepo.delete(riegoDomain.id);
    }
  }
}
