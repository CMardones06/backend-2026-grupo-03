import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';
import { ConsultarUsuariosDto } from './consultar-usuarios.dto';

describe('ConsultarUsuariosDto', () => {
  it('debe establecer los valores predeterminados', () => {
    const dto = plainToInstance(ConsultarUsuariosDto, {});

    expect(dto.ordenar_por).toBe('id');
    expect(dto.direccion).toBe('ASC');
    expect(dto.pagina).toBe(1);
    expect(dto.limite).toBe(10);
    expect(validateSync(dto)).toHaveLength(0);
  });

  it('debe aceptar una búsqueda de texto', () => {
    const dto = plainToInstance(ConsultarUsuariosDto, {
      busqueda: 'Maria',
    });

    expect(validateSync(dto)).toHaveLength(0);
  });

  it('debe rechazar una búsqueda que no sea texto', () => {
    const dto = plainToInstance(ConsultarUsuariosDto, {
      busqueda: 123,
    });

    expect(validateSync(dto).some((e) => e.property === 'busqueda')).toBe(true);
  });

  it('debe aceptar los roles admin y user', () => {
    for (const rol of ['admin', 'user']) {
      const dto = plainToInstance(ConsultarUsuariosDto, { rol });

      expect(validateSync(dto)).toHaveLength(0);
    }
  });

  it('debe rechazar un rol no permitido', () => {
    const dto = plainToInstance(ConsultarUsuariosDto, {
      rol: 'superadmin',
    });

    expect(validateSync(dto).some((e) => e.property === 'rol')).toBe(true);
  });

  it('debe transformar el filtro activo desde texto true', () => {
    const dto = plainToInstance(ConsultarUsuariosDto, {
      activo: 'true',
    });

    expect(dto.activo).toBe(true);
    expect(validateSync(dto)).toHaveLength(0);
  });

  it('debe transformar el filtro activo desde texto false', () => {
    const dto = plainToInstance(ConsultarUsuariosDto, {
      activo: 'false',
    });

    expect(dto.activo).toBe(false);
    expect(validateSync(dto)).toHaveLength(0);
  });

  it('debe aceptar valores booleanos directamente', () => {
    const dto = plainToInstance(ConsultarUsuariosDto, {
      activo: true,
    });

    expect(dto.activo).toBe(true);
    expect(validateSync(dto)).toHaveLength(0);
  });

  it('debe rechazar un filtro activo que no sea booleano', () => {
    const dto = plainToInstance(ConsultarUsuariosDto, {
      activo: 'otro',
    });

    expect(validateSync(dto).some((e) => e.property === 'activo')).toBe(true);
  });

  it('debe aceptar los campos permitidos para ordenar', () => {
    for (const ordenar_por of ['id', 'nombre', 'email', 'rol']) {
      const dto = plainToInstance(ConsultarUsuariosDto, {
        ordenar_por,
      });

      expect(validateSync(dto)).toHaveLength(0);
    }
  });

  it('debe rechazar un campo de ordenamiento no permitido', () => {
    const dto = plainToInstance(ConsultarUsuariosDto, {
      ordenar_por: 'password',
    });

    expect(validateSync(dto).some((e) => e.property === 'ordenar_por')).toBe(
      true,
    );
  });

  it('debe aceptar las direcciones ASC y DESC', () => {
    for (const direccion of ['ASC', 'DESC']) {
      const dto = plainToInstance(ConsultarUsuariosDto, {
        direccion,
      });

      expect(validateSync(dto)).toHaveLength(0);
    }
  });

  it('debe rechazar una dirección de ordenamiento no permitida', () => {
    const dto = plainToInstance(ConsultarUsuariosDto, {
      direccion: 'INVALID',
    });

    expect(validateSync(dto).some((e) => e.property === 'direccion')).toBe(
      true,
    );
  });

  it('debe convertir página y límite a números', () => {
    const dto = plainToInstance(ConsultarUsuariosDto, {
      pagina: '2',
      limite: '20',
    });

    expect(dto.pagina).toBe(2);
    expect(dto.limite).toBe(20);
    expect(validateSync(dto)).toHaveLength(0);
  });

  it('debe rechazar una página menor que uno', () => {
    const dto = plainToInstance(ConsultarUsuariosDto, {
      pagina: 0,
    });

    expect(validateSync(dto).some((e) => e.property === 'pagina')).toBe(true);
  });

  it('debe rechazar un límite menor que uno', () => {
    const dto = plainToInstance(ConsultarUsuariosDto, {
      limite: 0,
    });

    expect(validateSync(dto).some((e) => e.property === 'limite')).toBe(true);
  });
});
