import { EspecieMapper } from './especie.mapper';
import { EspecieDomain } from '../domain/especie.domain';

describe('EspecieMapper', () => {
  describe('toDomain', () => {
    it('debe convertir una entidad con todos sus campos', () => {
      const plantas = [{ id: 1 }];

      const resultado = EspecieMapper.toDomain({
        id: 1,
        nombre_comun: 'Monstera',
        nombre_cientifico: 'Monstera deliciosa',
        origen: 'América Central',
        descripcion: 'Planta tropical',
        plantas,
      } as any);

      expect(resultado).toBeInstanceOf(EspecieDomain);
      expect(resultado.id).toBe(1);
      expect(resultado.descripcion).toBe('Planta tropical');
      expect(resultado.plantas).toBe(plantas);
    });

    it('debe usar valores por defecto para descripción y plantas nulas', () => {
      const resultado = EspecieMapper.toDomain({
        id: 2,
        nombre_comun: 'Cactus',
        nombre_cientifico: 'Cactaceae',
        origen: 'América',
        descripcion: null,
        plantas: null,
      } as any);

      expect(resultado.descripcion).toBeNull();
      expect(resultado.plantas).toEqual([]);
    });
  });

  describe('toPersistence', () => {
    it('debe convertir el dominio incluyendo su identificador', () => {
      const domain = new EspecieDomain(
        5,
        'Monstera',
        'Monstera deliciosa',
        'América Central',
        'Planta tropical',
      );

      expect(EspecieMapper.toPersistence(domain)).toEqual({
        id: 5,
        nombre_comun: 'Monstera',
        nombre_cientifico: 'Monstera deliciosa',
        origen: 'América Central',
        descripcion: 'Planta tropical',
      });
    });

    it('no debe incluir el id si es nulo y debe omitir descripción nula', () => {
      const domain = new EspecieDomain(
        null,
        'Cactus',
        'Cactaceae',
        'América',
        null,
      );

      const resultado = EspecieMapper.toPersistence(domain);

      expect(resultado).not.toHaveProperty('id');
      expect(resultado.descripcion).toBeUndefined();
    });
  });

  describe('toResponse y toDetailResponse', () => {
    it('debe devolver los datos de la especie y normalizar descripción nula', () => {
      const domain = new EspecieDomain(
        1,
        'Cactus',
        'Cactaceae',
        'América',
        null,
      );

      expect(EspecieMapper.toResponse(domain)).toEqual({
        id: 1,
        nombre_comun: 'Cactus',
        nombre_cientifico: 'Cactaceae',
        origen: 'América',
        descripcion: null,
      });
    });

    it('debe incluir las plantas en la respuesta detallada', () => {
      const plantas = [{ id: 1 }];
      const domain = new EspecieDomain(
        1,
        'Monstera',
        'Monstera deliciosa',
        'América Central',
        'Planta tropical',
        plantas,
      );

      expect(EspecieMapper.toDetailResponse(domain).plantas).toBe(plantas);
    });

    it('debe usar una lista vacía cuando las plantas son nulas', () => {
      const domain = new EspecieDomain(
        1,
        'Cactus',
        'Cactaceae',
        'América',
        null,
        null as any,
      );

      expect(EspecieMapper.toDetailResponse(domain).plantas).toEqual([]);
    });
  });
});
