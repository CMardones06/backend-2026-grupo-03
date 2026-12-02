import { EstadoSalud } from './planta.domain';
import { RegistroRiegoDomain } from './registro-riego.domain';

describe('RegistroRiegoDomain', () => {
  const fechaPasada = new Date('2025-01-15T10:00:00');

  const crearRegistro = () => new RegistroRiegoDomain(1, 10, 250, fechaPasada);

  describe('constructor', () => {
    it('debe crear un registro de riego con datos válidos', () => {
      const registro = crearRegistro();

      expect(registro.id).toBe(1);
      expect(registro.planta_id).toBe(10);
      expect(registro.cantidad_ml).toBe(250);
      expect(registro.fecha_riego).toBe(fechaPasada);
      expect(registro.observaciones).toBeNull();
      expect(registro.planta).toBeNull();
    });

    it('debe permitir crear un registro sin identificador', () => {
      const registro = new RegistroRiegoDomain(null, 10, 100, fechaPasada);

      expect(registro.id).toBeNull();
    });

    it('debe utilizar la fecha actual por defecto', () => {
      const antes = new Date();
      const registro = new RegistroRiegoDomain(1, 10, 100);
      const despues = new Date();

      expect(registro.fecha_riego.getTime()).toBeGreaterThanOrEqual(
        antes.getTime(),
      );
      expect(registro.fecha_riego.getTime()).toBeLessThanOrEqual(
        despues.getTime(),
      );
    });

    it('debe rechazar una cantidad de agua igual a cero', () => {
      expect(() => new RegistroRiegoDomain(1, 10, 0, fechaPasada)).toThrow(
        'La cantidad de agua (ml) debe ser mayor a 0',
      );
    });

    it('debe rechazar una cantidad de agua negativa', () => {
      expect(() => new RegistroRiegoDomain(1, 10, -100, fechaPasada)).toThrow(
        'La cantidad de agua (ml) debe ser mayor a 0',
      );
    });

    it('debe rechazar una cantidad de agua no definida', () => {
      expect(
        () =>
          new RegistroRiegoDomain(
            1,
            10,
            undefined as unknown as number,
            fechaPasada,
          ),
      ).toThrow('La cantidad de agua (ml) debe ser mayor a 0');
    });

    it('debe rechazar una fecha de riego futura', () => {
      const fechaFutura = new Date(Date.now() + 60_000);

      expect(() => new RegistroRiegoDomain(1, 10, 100, fechaFutura)).toThrow(
        'La fecha de riego no puede ser posterior a la fecha y hora actual',
      );
    });

    it('debe permitir una observación y una planta asociada', () => {
      const planta = { id: 10 };
      const registro = new RegistroRiegoDomain(
        1,
        10,
        250,
        fechaPasada,
        'Riego abundante',
        planta,
      );

      expect(registro.observaciones).toBe('Riego abundante');
      expect(registro.planta).toBe(planta);
    });
  });

  describe('validarPlantaAptaParaRiego', () => {
    it('debe permitir regar una planta saludable', () => {
      expect(() =>
        RegistroRiegoDomain.validarPlantaAptaParaRiego(EstadoSalud.SALUDABLE),
      ).not.toThrow();
    });

    it('debe permitir regar una planta sin estado definido', () => {
      expect(() =>
        RegistroRiegoDomain.validarPlantaAptaParaRiego(),
      ).not.toThrow();
    });

    it('debe rechazar una planta con estado MUERTA', () => {
      expect(() =>
        RegistroRiegoDomain.validarPlantaAptaParaRiego('MUERTA'),
      ).toThrow(
        'No se puede registrar o asociar un riego a una planta en estado muerta',
      );
    });

    it('debe rechazar una planta con estado MUERTO', () => {
      expect(() =>
        RegistroRiegoDomain.validarPlantaAptaParaRiego('MUERTO'),
      ).toThrow(
        'No se puede registrar o asociar un riego a una planta en estado muerta',
      );
    });

    it('debe rechazar el estado EstadoSalud.MUERTA', () => {
      expect(() =>
        RegistroRiegoDomain.validarPlantaAptaParaRiego(EstadoSalud.MUERTA),
      ).toThrow(
        'No se puede registrar o asociar un riego a una planta en estado muerta',
      );
    });

    it('debe normalizar el estado recibido a mayúsculas', () => {
      expect(() =>
        RegistroRiegoDomain.validarPlantaAptaParaRiego('muerto'),
      ).toThrow(
        'No se puede registrar o asociar un riego a una planta en estado muerta',
      );
    });
  });

  describe('actualizarDatos', () => {
    it('debe actualizar todos los datos permitidos', () => {
      const registro = crearRegistro();
      const planta = { id: 20 };
      const nuevaFecha = new Date('2025-02-01T10:00:00');

      registro.actualizarDatos({
        planta_id: 20,
        planta,
        cantidad_ml: 500,
        fecha_riego: nuevaFecha,
        observaciones: 'Riego actualizado',
      });

      expect(registro.planta_id).toBe(20);
      expect(registro.planta).toBe(planta);
      expect(registro.cantidad_ml).toBe(500);
      expect(registro.fecha_riego).toBe(nuevaFecha);
      expect(registro.observaciones).toBe('Riego actualizado');
    });

    it('debe permitir actualizar las observaciones a null', () => {
      const registro = new RegistroRiegoDomain(
        1,
        10,
        250,
        fechaPasada,
        'Observación anterior',
      );

      registro.actualizarDatos({ observaciones: null });

      expect(registro.observaciones).toBeNull();
    });

    it('debe rechazar una actualización con cantidad igual a cero', () => {
      const registro = crearRegistro();

      expect(() => registro.actualizarDatos({ cantidad_ml: 0 })).toThrow(
        'La cantidad de agua (ml) debe ser mayor a 0',
      );
    });

    it('debe rechazar una actualización con fecha futura', () => {
      const registro = crearRegistro();
      const fechaFutura = new Date(Date.now() + 60_000);

      expect(() =>
        registro.actualizarDatos({ fecha_riego: fechaFutura }),
      ).toThrow(
        'La fecha de riego no puede ser posterior a la fecha y hora actual',
      );
    });

    it('debe conservar los datos cuando la actualización está vacía', () => {
      const registro = crearRegistro();

      registro.actualizarDatos({});

      expect(registro.planta_id).toBe(10);
      expect(registro.cantidad_ml).toBe(250);
      expect(registro.fecha_riego).toBe(fechaPasada);
    });
  });
});
