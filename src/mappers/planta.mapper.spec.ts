import { PlantaMapper } from './planta.mapper';
import { Planta } from '../schemas/entities/planta.entity';
import { PlantaDomain, EstadoSalud } from '../domain/planta.domain';

describe('PlantaMapper', () => {
  const crearPlantaOrm = (datos: Partial<Planta> = {}): Planta =>
    ({
      id: 1,
      apodo: 'Monstera',
      ubicacion: 'Living',
      estado_salud: EstadoSalud.SALUDABLE,
      fecha_adquisicion: '2026-01-10',
      especie_id: 2,
      usuario_id: 3,
      especie: undefined,
      usuario: undefined,
      riegos: [],
      ...datos,
    }) as Planta;

  const crearPlantaDomain = (datos: Partial<PlantaDomain> = {}): PlantaDomain =>
    new PlantaDomain(
      datos.id === undefined ? 1 : datos.id,
      datos.apodo ?? 'Monstera',
      datos.ubicacion ?? 'Living',
      datos.estado_salud ?? EstadoSalud.SALUDABLE,
      datos.fecha_adquisicion ?? null,
      datos.especie_id ?? null,
      datos.usuario_id ?? null,
      datos.especie ?? null,
      datos.usuario ?? null,
      datos.riegos,
    );

  describe('toDomain', () => {
    it('debe convertir una entidad con sus identificadores directos', () => {
      const orm = crearPlantaOrm();

      const resultado = PlantaMapper.toDomain(orm);

      expect(resultado).toBeInstanceOf(PlantaDomain);
      expect(resultado.id).toBe(1);
      expect(resultado.apodo).toBe('Monstera');
      expect(resultado.especie_id).toBe(2);
      expect(resultado.usuario_id).toBe(3);
      expect(resultado.fecha_adquisicion).toBe('2026-01-10');
    });

    it('debe obtener los identificadores desde las relaciones cuando los directos son undefined', () => {
      const especie = { id: 20 };
      const usuario = { id: 30 };

      const orm = crearPlantaOrm({
        especie_id: undefined,
        usuario_id: undefined,
        especie: especie as any,
        usuario: usuario as any,
      });

      const resultado = PlantaMapper.toDomain(orm);

      expect(resultado.especie_id).toBe(20);
      expect(resultado.usuario_id).toBe(30);
      expect(resultado.especie).toBe(especie);
      expect(resultado.usuario).toBe(usuario);
    });

    it('debe usar null cuando no existen fecha ni identificadores ni relaciones', () => {
      const orm = crearPlantaOrm({
        fecha_adquisicion: undefined,
        especie_id: undefined,
        usuario_id: undefined,
        especie: undefined,
        usuario: undefined,
      });

      const resultado = PlantaMapper.toDomain(orm);

      expect(resultado.fecha_adquisicion).toBeNull();
      expect(resultado.especie_id).toBeNull();
      expect(resultado.usuario_id).toBeNull();
      expect(resultado.especie).toBeNull();
      expect(resultado.usuario).toBeNull();
    });
  });

  describe('toPersistence', () => {
    it('debe convertir el dominio a entidad incluyendo el ID', () => {
      const domain = crearPlantaDomain({
        id: 5,
        fecha_adquisicion: '2026-02-15',
        especie_id: 10,
        usuario_id: 15,
      });

      const resultado = PlantaMapper.toPersistence(domain);

      expect(resultado).toEqual({
        id: 5,
        apodo: 'Monstera',
        ubicacion: 'Living',
        estado_salud: EstadoSalud.SALUDABLE,
        fecha_adquisicion: '2026-02-15',
        especie_id: 10,
        usuario_id: 15,
      });
    });

    it('debe omitir el ID cuando se trata de una planta nueva', () => {
      const domain = crearPlantaDomain({
        id: null,
        fecha_adquisicion: null,
        especie_id: null,
        usuario_id: null,
      });

      const resultado = PlantaMapper.toPersistence(domain);

      expect(resultado).not.toHaveProperty('id');
      expect(resultado.fecha_adquisicion).toBeUndefined();
      expect(resultado.especie_id).toBeUndefined();
      expect(resultado.usuario_id).toBeUndefined();
    });
  });

  describe('toResponse', () => {
    it('debe convertir una planta incluyendo usuario y riegos', () => {
      const especie = { id: 2, nombre_comun: 'Monstera' };
      const usuario = {
        id: 3,
        nombre: 'Ana',
        email: 'ana@example.com',
        password_hash: 'no-debe-exponerse',
      };
      const riegos = [{ id: 8, cantidad_ml: 200 }];

      const domain = crearPlantaDomain({
        especie,
        usuario,
        riegos,
      });

      const resultado = PlantaMapper.toResponse(domain);

      expect(resultado.especie).toBe(especie);
      expect(resultado.usuario).toEqual({
        id: 3,
        nombre: 'Ana',
        email: 'ana@example.com',
      });
      expect(resultado.usuario).not.toHaveProperty('password_hash');
      expect(resultado.riegos).toBe(riegos);
    });

    it('debe usar los identificadores de las relaciones cuando los directos son null', () => {
      const domain = crearPlantaDomain({
        especie_id: null,
        usuario_id: null,
        especie: { id: 22 },
        usuario: { id: 33, nombre: 'Luis', email: 'luis@example.com' },
      });

      const resultado = PlantaMapper.toResponse(domain);

      expect(resultado.especie_id).toBe(22);
      expect(resultado.usuario_id).toBe(33);
    });

    it('debe devolver null para relaciones ausentes y omitir riegos undefined', () => {
      const domain = crearPlantaDomain({
        especie_id: null,
        usuario_id: null,
        especie: null,
        usuario: null,
        riegos: undefined,
      });

      const resultado = PlantaMapper.toResponse(domain);

      expect(resultado.especie_id).toBeNull();
      expect(resultado.usuario_id).toBeNull();
      expect(resultado.especie).toBeNull();
      expect(resultado.usuario).toBeNull();
      expect(resultado).not.toHaveProperty('riegos');
    });

    it('debe incluir riegos cuando están definidos como una lista vacía', () => {
      const domain = crearPlantaDomain({ riegos: [] });

      const resultado = PlantaMapper.toResponse(domain);

      expect(resultado).toHaveProperty('riegos', []);
    });
  });
});
