import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, FindOptionsOrder, Like, FindOptionsWhere } from 'typeorm';
import { Usuario } from '../schemas/entities/usuario.entity';
import { UsuarioDomain } from '../domain/usuario.domain';
import { UsuarioMapper } from '../mappers/usuario.mapper';

export type ConsultaUsuarios = {
  busqueda?: string;
  rol?: 'admin' | 'user' | string;
  activo?: boolean;
  ordenar_por: 'id' | 'nombre' | 'email' | 'rol';
  direccion: 'asc' | 'desc' | 'ASC' | 'DESC';
  pagina: number;
  limite: number;
};

@Injectable()
export class UsuarioRepository {
  constructor(
    @InjectRepository(Usuario)
    private readonly repository: Repository<Usuario>,
  ) {}

  async findAll(
    consulta: ConsultaUsuarios,
  ): Promise<[UsuarioDomain[], number]> {
    const dir =
      String(consulta.direccion).toUpperCase() === 'DESC' ? 'DESC' : 'ASC';

    const orden: FindOptionsOrder<Usuario> = {
      [consulta.ordenar_por]: dir,
    };

    if (consulta.ordenar_por !== 'id') {
      orden.id = 'ASC';
    }

    const baseWhere: FindOptionsWhere<Usuario> = {};
    if (consulta.rol) baseWhere.rol = consulta.rol;
    if (consulta.activo !== undefined) baseWhere.activo = consulta.activo;

    const where: FindOptionsWhere<Usuario> | FindOptionsWhere<Usuario>[] =
      consulta.busqueda
        ? [
            { ...baseWhere, nombre: Like(`%${consulta.busqueda}%`) },
            { ...baseWhere, email: Like(`%${consulta.busqueda}%`) },
          ]
        : baseWhere;

    const [entities, total] = await this.repository.findAndCount({
      where,
      order: orden,
      skip: (consulta.pagina - 1) * consulta.limite,
      take: consulta.limite,
    });

    return [entities.map((u) => UsuarioMapper.toDomain(u)), total];
  }

  async findById(id: number): Promise<UsuarioDomain | null> {
    const entity = await this.repository.findOneBy({ id });
    return entity ? UsuarioMapper.toDomain(entity) : null;
  }

  async findByIdWithRelations(id: number): Promise<UsuarioDomain | null> {
    const entity = await this.repository.findOne({
      where: { id },
      relations: { plantas: true },
    });
    return entity ? UsuarioMapper.toDomain(entity) : null;
  }

  async findByEmail(email: string): Promise<UsuarioDomain | null> {
    const entity = await this.repository.findOneBy({
      email: email.trim().toLowerCase(),
    });
    return entity ? UsuarioMapper.toDomain(entity) : null;
  }

  async save(usuarioDomain: UsuarioDomain): Promise<UsuarioDomain> {
    const ormData = UsuarioMapper.toPersistence(usuarioDomain);
    const guardado = await this.repository.save(ormData);
    const completo = await this.findByIdWithRelations(guardado.id);
    return completo ?? UsuarioMapper.toDomain(guardado);
  }

  async incrementTokenVersion(usuarioId: number): Promise<void> {
    await this.repository.increment({ id: usuarioId }, 'token_version', 1);
  }

  async updatePasswordAndInvalidateSessions(
    usuarioId: number,
    newPasswordHash: string,
  ): Promise<void> {
    const usuario = await this.findById(usuarioId);
    if (!usuario) return;
    usuario.cambiarPasswordEInvalidarSesiones(newPasswordHash);
    await this.save(usuario);
  }

  async remove(usuarioDomain: UsuarioDomain): Promise<void> {
    if (usuarioDomain.id !== null) {
      await this.repository.delete(usuarioDomain.id);
    }
  }
}
