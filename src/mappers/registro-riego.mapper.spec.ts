import { RegistroRiegoMapper } from './registro-riego.mapper';
import { RegistroRiegoDomain } from '../domain/registro-riego.domain';

describe('RegistroRiegoMapper', () => {
  describe('toDomain', () => {
    it('debe conservar la fecha cuando ya es un objeto Date', () => {
      const fecha = new Date('2026-11-20T10:00:00.000Z');

      const resultado = RegistroRiegoMapper.toDomain({
        id: 1,
        planta_id: 2,
        cantidad_ml: 500,
        fecha_riego: fecha,
        observaciones: 'Riego matinal',
        planta: { id: 2 },
      } as any);

      expect(resultado).toBeInstanceOf(RegistroRiegoDomain);
      expect(resultado.fecha_riego).toBe(fecha);
      expect(resultado.observaciones).toBe('Riego matinal');
      expect(resultado.planta).toEqual({ id: 2 });
    });

    it('debe convertir una fecha de texto a Date', () => {
      const resultado = RegistroRiegoMapper.toDomain({
        id: 2,
        planta_id: 3,
        cantidad_ml: 300,
        fecha_riego: '2026-11-20T10:00:00.000Z',
        observaciones: null,
        planta: null,
      } as any);

      expect(resultado.fecha_riego).toBeInstanceOf(Date);
      expect(resultado.observaciones).toBeNull();
      expect(resultado.planta).toBeNull();
    });
  });

  describe('toPersistence', () => {
    it('debe convertir el dominio incluyendo el identificador', () => {
      const fecha = new Date('2026-11-20T10:00:00.000Z');
      const domain = new RegistroRiegoDomain(10, 2, 500, fecha, 'Riego');

      expect(RegistroRiegoMapper.toPersistence(domain)).toEqual({
        id: 10,
        planta_id: 2,
        cantidad_ml: 500,
        fecha_riego: fecha,
        observaciones: 'Riego',
      });
    });

    it('no debe incluir el id si es nulo y debe omitir observaciones nulas', () => {
      const fecha = new Date('2026-11-20T10:00:00.000Z');
      const domain = new RegistroRiegoDomain(null, 2, 500, fecha, null);

      const resultado = RegistroRiegoMapper.toPersistence(domain);

      expect(resultado).not.toHaveProperty('id');
      expect(resultado.observaciones).toBeUndefined();
    });
  });

  describe('toResponse', () => {
    it('debe convertir la fecha Date a ISO y conservar las relaciones', () => {
      const fecha = new Date('2026-11-20T10:00:00.000Z');
      const planta = { id: 2 };

      const domain = new RegistroRiegoDomain(1, 2, 500, fecha, 'Riego', planta);

      expect(RegistroRiegoMapper.toResponse(domain)).toEqual({
        id: 1,
        planta_id: 2,
        fecha_riego: fecha.toISOString(),
        cantidad_ml: 500,
        observaciones: 'Riego',
        planta,
      });
    });

    it('debe convertir una fecha no Date a texto y usar null en campos opcionales', () => {
      const domain = new RegistroRiegoDomain(
        2,
        3,
        300,
        new Date('2026-11-20T10:00:00.000Z'),
        null,
        null,
      );

      (domain as any).fecha_riego = '2026-11-20';

      expect(RegistroRiegoMapper.toResponse(domain)).toEqual({
        id: 2,
        planta_id: 3,
        fecha_riego: '2026-11-20',
        cantidad_ml: 300,
        observaciones: null,
        planta: null,
      });
    });
  });
});
