import { EspecieDomain } from './especie.domain';

describe('EspecieDomain', () => {
  const datosValidos = {
    id: 1,
    nombre_comun: 'Rosa',
    nombre_cientifico: 'Rosa rubiginosa',
    origen: 'Chile',
  };

  it('debe crear una especie con datos válidos', () => {
    const especie = new EspecieDomain(
      datosValidos.id,
      datosValidos.nombre_comun,
      datosValidos.nombre_cientifico,
      datosValidos.origen,
    );

    expect(especie.nombre_comun).toBe('Rosa');
    expect(especie.descripcion).toBeNull();
    expect(especie.plantas).toEqual([]);
  });

  it('debe permitir crear una especie sin identificador', () => {
    const especie = new EspecieDomain(null, 'Rosa', 'Rosa rubiginosa', 'Chile');

    expect(especie.id).toBeNull();
  });

  it('debe rechazar un nombre común vacío', () => {
    expect(() => new EspecieDomain(1, '', 'Rosa rubiginosa', 'Chile')).toThrow(
      'El nombre común debe tener al menos 3 caracteres',
    );
  });

  it('debe rechazar un nombre común con menos de tres caracteres', () => {
    expect(
      () => new EspecieDomain(1, 'Ro', 'Rosa rubiginosa', 'Chile'),
    ).toThrow('El nombre común debe tener al menos 3 caracteres');
  });

  it('debe rechazar un nombre común compuesto solo por espacios', () => {
    expect(
      () => new EspecieDomain(1, '   ', 'Rosa rubiginosa', 'Chile'),
    ).toThrow('El nombre común debe tener al menos 3 caracteres');
  });

  it('debe rechazar un nombre científico vacío', () => {
    expect(() => new EspecieDomain(1, 'Rosa', '', 'Chile')).toThrow(
      'El nombre científico es obligatorio',
    );
  });

  it('debe rechazar un nombre científico compuesto solo por espacios', () => {
    expect(() => new EspecieDomain(1, 'Rosa', '   ', 'Chile')).toThrow(
      'El nombre científico es obligatorio',
    );
  });

  it('debe actualizar todos los datos permitidos', () => {
    const especie = new EspecieDomain(
      1,
      'Rosa',
      'Rosa rubiginosa',
      'Chile',
      'Descripción inicial',
    );

    especie.actualizarDatos({
      nombre_comun: 'Lavanda',
      nombre_cientifico: 'Lavandula angustifolia',
      origen: 'Mediterráneo',
      descripcion: 'Planta aromática',
    });

    expect(especie.nombre_comun).toBe('Lavanda');
    expect(especie.nombre_cientifico).toBe('Lavandula angustifolia');
    expect(especie.origen).toBe('Mediterráneo');
    expect(especie.descripcion).toBe('Planta aromática');
  });

  it('debe actualizar solamente el nombre común', () => {
    const especie = new EspecieDomain(1, 'Rosa', 'Rosa rubiginosa', 'Chile');

    especie.actualizarDatos({ nombre_comun: 'Tulipán' });

    expect(especie.nombre_comun).toBe('Tulipán');
    expect(especie.nombre_cientifico).toBe('Rosa rubiginosa');
    expect(especie.origen).toBe('Chile');
  });

  it('debe permitir actualizar la descripción a null', () => {
    const especie = new EspecieDomain(
      1,
      'Rosa',
      'Rosa rubiginosa',
      'Chile',
      'Descripción',
    );

    especie.actualizarDatos({ descripcion: null });

    expect(especie.descripcion).toBeNull();
  });

  it('debe rechazar una actualización con nombre común inválido', () => {
    const especie = new EspecieDomain(1, 'Rosa', 'Rosa rubiginosa', 'Chile');

    expect(() => especie.actualizarDatos({ nombre_comun: 'Ro' })).toThrow(
      'El nombre común debe tener al menos 3 caracteres',
    );
  });

  it('debe rechazar una actualización con nombre científico vacío', () => {
    const especie = new EspecieDomain(1, 'Rosa', 'Rosa rubiginosa', 'Chile');

    expect(() => especie.actualizarDatos({ nombre_cientifico: '   ' })).toThrow(
      'El nombre científico es obligatorio',
    );
  });

  it('debe conservar los datos cuando la actualización está vacía', () => {
    const especie = new EspecieDomain(1, 'Rosa', 'Rosa rubiginosa', 'Chile');

    especie.actualizarDatos({});

    expect(especie.nombre_comun).toBe('Rosa');
    expect(especie.nombre_cientifico).toBe('Rosa rubiginosa');
    expect(especie.origen).toBe('Chile');
  });
});
