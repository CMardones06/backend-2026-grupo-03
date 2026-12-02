import { EstadoSalud, PlantaDomain } from './planta.domain';

describe('PlantaDomain', () => {
  const crearPlanta = () => new PlantaDomain(1, 'Monstera', 'Living');

  describe('constructor', () => {
    it('debe crear una planta con datos válidos y valores por defecto', () => {
      const planta = crearPlanta();

      expect(planta.id).toBe(1);
      expect(planta.apodo).toBe('Monstera');
      expect(planta.ubicacion).toBe('Living');
      expect(planta.estado_salud).toBe(EstadoSalud.SALUDABLE);
      expect(planta.fecha_adquisicion).toBeNull();
      expect(planta.especie_id).toBeNull();
      expect(planta.usuario_id).toBeNull();
      expect(planta.especie).toBeNull();
      expect(planta.usuario).toBeNull();
    });

    it('debe permitir crear una planta sin identificador', () => {
      const planta = new PlantaDomain(
        null,
        'Cactus',
        'Terraza',
        EstadoSalud.EXCELENTE,
      );

      expect(planta.id).toBeNull();
      expect(planta.estado_salud).toBe(EstadoSalud.EXCELENTE);
    });

    it('debe aceptar los distintos estados de salud válidos', () => {
      for (const estado of Object.values(EstadoSalud)) {
        expect(
          () => new PlantaDomain(1, 'Planta', 'Jardín', estado),
        ).not.toThrow();
      }
    });

    it('debe rechazar un apodo vacío', () => {
      expect(() => new PlantaDomain(1, '', 'Living')).toThrow(
        'El apodo de la planta debe tener al menos 2 caracteres',
      );
    });

    it('debe rechazar un apodo de un solo carácter', () => {
      expect(() => new PlantaDomain(1, 'A', 'Living')).toThrow(
        'El apodo de la planta debe tener al menos 2 caracteres',
      );
    });

    it('debe rechazar un apodo compuesto solo por espacios', () => {
      expect(() => new PlantaDomain(1, '   ', 'Living')).toThrow(
        'El apodo de la planta debe tener al menos 2 caracteres',
      );
    });

    it('debe rechazar una ubicación vacía', () => {
      expect(() => new PlantaDomain(1, 'Monstera', '')).toThrow(
        'La ubicación de la planta es obligatoria',
      );
    });

    it('debe rechazar una ubicación compuesta solo por espacios', () => {
      expect(() => new PlantaDomain(1, 'Monstera', '   ')).toThrow(
        'La ubicación de la planta es obligatoria',
      );
    });

    it('debe rechazar un estado de salud inválido', () => {
      expect(
        () => new PlantaDomain(1, 'Monstera', 'Living', 'Desconocido'),
      ).toThrow('Estado de salud inválido: Desconocido');
    });
  });

  describe('actualizarDatos', () => {
    it('debe actualizar todos los datos permitidos', () => {
      const planta = crearPlanta();
      const especie = { id: 2 };
      const usuario = { id: 3 };

      planta.actualizarDatos({
        apodo: 'Cactus',
        ubicacion: 'Terraza',
        estado_salud: EstadoSalud.EXCELENTE,
        fecha_adquisicion: '2026-01-15',
        especie_id: 2,
        usuario_id: 3,
        especie,
        usuario,
      });

      expect(planta.apodo).toBe('Cactus');
      expect(planta.ubicacion).toBe('Terraza');
      expect(planta.estado_salud).toBe(EstadoSalud.EXCELENTE);
      expect(planta.fecha_adquisicion).toBe('2026-01-15');
      expect(planta.especie_id).toBe(2);
      expect(planta.usuario_id).toBe(3);
      expect(planta.especie).toBe(especie);
      expect(planta.usuario).toBe(usuario);
    });

    it('debe actualizar solamente el apodo', () => {
      const planta = crearPlanta();

      planta.actualizarDatos({ apodo: 'Helecho' });

      expect(planta.apodo).toBe('Helecho');
      expect(planta.ubicacion).toBe('Living');
    });

    it('debe permitir actualizar la fecha de adquisición a null', () => {
      const planta = new PlantaDomain(
        1,
        'Monstera',
        'Living',
        EstadoSalud.SALUDABLE,
        '2025-01-01',
      );

      planta.actualizarDatos({ fecha_adquisicion: null });

      expect(planta.fecha_adquisicion).toBeNull();
    });

    it('debe permitir actualizar los identificadores a null', () => {
      const planta = new PlantaDomain(
        1,
        'Monstera',
        'Living',
        EstadoSalud.SALUDABLE,
        null,
        2,
        3,
      );

      planta.actualizarDatos({
        especie_id: null,
        usuario_id: null,
      });

      expect(planta.especie_id).toBeNull();
      expect(planta.usuario_id).toBeNull();
    });

    it('debe permitir actualizar las relaciones a null', () => {
      const planta = crearPlanta();

      planta.especie = { id: 2 };
      planta.usuario = { id: 3 };

      planta.actualizarDatos({
        especie: null,
        usuario: null,
      });

      expect(planta.especie).toBeNull();
      expect(planta.usuario).toBeNull();
    });

    it('debe rechazar una actualización con apodo inválido', () => {
      const planta = crearPlanta();

      expect(() => planta.actualizarDatos({ apodo: 'A' })).toThrow(
        'El apodo de la planta debe tener al menos 2 caracteres',
      );
    });

    it('debe rechazar una actualización con ubicación vacía', () => {
      const planta = crearPlanta();

      expect(() => planta.actualizarDatos({ ubicacion: ' ' })).toThrow(
        'La ubicación de la planta es obligatoria',
      );
    });

    it('debe rechazar una actualización con estado inválido', () => {
      const planta = crearPlanta();

      expect(() =>
        planta.actualizarDatos({ estado_salud: 'Desconocido' }),
      ).toThrow('Estado de salud inválido: Desconocido');
    });

    it('debe conservar los datos cuando la actualización está vacía', () => {
      const planta = crearPlanta();

      planta.actualizarDatos({});

      expect(planta.apodo).toBe('Monstera');
      expect(planta.ubicacion).toBe('Living');
      expect(planta.estado_salud).toBe(EstadoSalud.SALUDABLE);
    });
  });
});
