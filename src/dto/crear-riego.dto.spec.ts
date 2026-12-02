import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';
import { CrearRiegoDto, RiegoRespuestaDto } from './crear-riego.dto';

describe('CrearRiegoDto', () => {
  const datosValidos = {
    planta_id: 1,
    cantidad_ml: 500,
  };

  it('debe aceptar los datos mínimos válidos', () => {
    const dto = plainToInstance(CrearRiegoDto, datosValidos);

    expect(validateSync(dto)).toHaveLength(0);
  });

  it('debe aceptar una fecha ISO válida', () => {
    const dto = plainToInstance(CrearRiegoDto, {
      ...datosValidos,
      fecha_riego: '2026-11-02T09:00:00Z',
    });

    expect(validateSync(dto)).toHaveLength(0);
  });

  it('debe rechazar una fecha inválida', () => {
    const dto = plainToInstance(CrearRiegoDto, {
      ...datosValidos,
      fecha_riego: 'fecha-invalida',
    });

    expect(validateSync(dto).some((e) => e.property === 'fecha_riego')).toBe(
      true,
    );
  });

  it('debe aceptar observaciones de hasta 100 caracteres', () => {
    const dto = plainToInstance(CrearRiegoDto, {
      ...datosValidos,
      observaciones: 'a'.repeat(100),
    });

    expect(validateSync(dto)).toHaveLength(0);
  });

  it('debe rechazar observaciones que superen 100 caracteres', () => {
    const dto = plainToInstance(CrearRiegoDto, {
      ...datosValidos,
      observaciones: 'a'.repeat(101),
    });

    expect(validateSync(dto).some((e) => e.property === 'observaciones')).toBe(
      true,
    );
  });

  it('debe rechazar observaciones que no sean texto', () => {
    const dto = plainToInstance(CrearRiegoDto, {
      ...datosValidos,
      observaciones: 123,
    });

    expect(validateSync(dto).some((e) => e.property === 'observaciones')).toBe(
      true,
    );
  });

  it('debe rechazar una cantidad de agua no positiva', () => {
    const dto = plainToInstance(CrearRiegoDto, {
      ...datosValidos,
      cantidad_ml: 0,
    });

    expect(validateSync(dto).some((e) => e.property === 'cantidad_ml')).toBe(
      true,
    );
  });

  it('debe rechazar un identificador de planta menor que uno', () => {
    const dto = plainToInstance(CrearRiegoDto, {
      ...datosValidos,
      planta_id: 0,
    });

    expect(validateSync(dto).some((e) => e.property === 'planta_id')).toBe(
      true,
    );
  });
  it('debe aceptar valores null en los campos opcionales', () => {
    const dto = plainToInstance(CrearRiegoDto, {
      ...datosValidos,
      fecha_riego: null,
      observaciones: null,
    });

    expect(validateSync(dto)).toHaveLength(0);
  });
  describe('RiegoRespuestaDto', () => {
    it('debe aceptar una respuesta con planta asociada', () => {
      const respuesta = new RiegoRespuestaDto();
      respuesta.planta = {
        id: 1,
        apodo: 'Monstera',
      };

      expect(respuesta.planta).toBeDefined();
    });

    it('debe aceptar una respuesta sin planta asociada', () => {
      const respuesta = new RiegoRespuestaDto();
      respuesta.planta = undefined;

      expect(respuesta.planta).toBeUndefined();
    });

    it('debe aceptar una planta asociada nula', () => {
      const respuesta = new RiegoRespuestaDto();
      respuesta.planta = null;

      expect(respuesta.planta).toBeNull();
    });
  });
});
