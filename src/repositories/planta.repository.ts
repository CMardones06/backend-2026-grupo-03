import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Planta } from '../schemas/entities/planta.entity';
import { PlantaDomain } from '../domain/planta.domain';
import { PlantaMapper } from '../mappers/planta.mapper';

@Injectable()
export class PlantaRepository {
  constructor(
    @InjectRepository(Planta)
    private readonly ormRepo: Repository<Planta>,
  ) {}

  async save(plantaDomain: PlantaDomain): Promise<PlantaDomain> {
    const ormData = PlantaMapper.toPersistence(plantaDomain);
    const guardada = await this.ormRepo.save(ormData);
    // Recargamos con relaciones para devolver la entidad completa al mapper de respuesta
    const completa = await this.findByIdWithRelations(guardada.id);
    return completa ?? PlantaMapper.toDomain(guardada);
  }

  async findAndCountPaginated(
    skip: number,
    take: number,
  ): Promise<[PlantaDomain[], number]> {
    const [entities, total] = await this.ormRepo.findAndCount({
      take,
      skip,
      relations: {
        especie: true,
        usuario: true,
        riegos: true,
      },
    });
    return [entities.map((p) => PlantaMapper.toDomain(p)), total];
  }

  async findByIdWithRelations(id: number): Promise<PlantaDomain | null> {
    const entity = await this.ormRepo.findOne({
      where: { id },
      relations: {
        especie: true,
        usuario: true,
        riegos: true,
      },
    });
    return entity ? PlantaMapper.toDomain(entity) : null;
  }

  async findById(id: number): Promise<PlantaDomain | null> {
    const entity = await this.ormRepo.findOneBy({ id });
    return entity ? PlantaMapper.toDomain(entity) : null;
  }

  async remove(plantaDomain: PlantaDomain): Promise<void> {
    if (plantaDomain.id !== null) {
      await this.ormRepo.delete(plantaDomain.id);
    }
  }
}
