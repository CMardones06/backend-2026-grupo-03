import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';
import { CrearPlantaDto, PlantaRespuestaDto } from './crear-planta.dto';
import { EstadoSalud } from '../schemas/entities/planta.entity';

describe('CrearPlantaDto', () => {
  const datosValidos = {
    apodo: 'Monstera de la Sala',
    fecha_adquisicion: '2026-11-01',
    ubicacion: 'Living',
    especie_id: 1,
    usuario_id: 1,
  };

  it('debe aceptar los datos mínimos válidos', () => {
    const dto = plainToInstance(CrearPlantaDto, datosValidos);
    expect(validateSync(dto)).toHaveLength(0);
  });

  it('debe aceptar un estado de salud válido', () => {
    const dto = plainToInstance(CrearPlantaDto, {
      ...datosValidos,
      estado_salud: EstadoSalud.SALUDABLE,
    });
    expect(validateSync(dto)).toHaveLength(0);
  });

  it('debe rechazar un estado de salud inexistente', () => {
    const dto = plainToInstance(CrearPlantaDto, {
      ...datosValidos,
      estado_salud: 'Estado inválido',
    });
    expect(validateSync(dto).some((e) => e.property === 'estado_salud')).toBe(
      true,
    );
  });

  it('debe aceptar un apodo de 100 caracteres', () => {
    const dto = plainToInstance(CrearPlantaDto, {
      ...datosValidos,
      apodo: 'a'.repeat(100),
    });
    expect(validateSync(dto)).toHaveLength(0);
  });

  it('debe rechazar un apodo que supere 100 caracteres', () => {
    const dto = plainToInstance(CrearPlantaDto, {
      ...datosValidos,
      apodo: 'a'.repeat(101),
    });
    expect(validateSync(dto).some((e) => e.property === 'apodo')).toBe(true);
  });

  it('debe rechazar un apodo que no sea texto', () => {
    const dto = plainToInstance(CrearPlantaDto, {
      ...datosValidos,
      apodo: 123,
    });
    expect(validateSync(dto).some((e) => e.property === 'apodo')).toBe(true);
  });

  it('debe rechazar una fecha de adquisición inválida', () => {
    const dto = plainToInstance(CrearPlantaDto, {
      ...datosValidos,
      fecha_adquisicion: 'fecha-invalida',
    });
    expect(
      validateSync(dto).some((e) => e.property === 'fecha_adquisicion'),
    ).toBe(true);
  });

  it('debe rechazar una ubicación que supere 50 caracteres', () => {
    const dto = plainToInstance(CrearPlantaDto, {
      ...datosValidos,
      ubicacion: 'a'.repeat(51),
    });
    expect(validateSync(dto).some((e) => e.property === 'ubicacion')).toBe(
      true,
    );
  });

  it('debe rechazar una ubicación que no sea texto', () => {
    const dto = plainToInstance(CrearPlantaDto, {
      ...datosValidos,
      ubicacion: 123,
    });
    expect(validateSync(dto).some((e) => e.property === 'ubicacion')).toBe(
      true,
    );
  });

  it('debe rechazar un identificador de especie menor que uno', () => {
    const dto = plainToInstance(CrearPlantaDto, {
      ...datosValidos,
      especie_id: 0,
    });
    expect(validateSync(dto).some((e) => e.property === 'especie_id')).toBe(
      true,
    );
  });

  it('debe rechazar un identificador de usuario que no sea entero', () => {
    const dto = plainToInstance(CrearPlantaDto, {
      ...datosValidos,
      usuario_id: 1.5,
    });
    expect(validateSync(dto).some((e) => e.property === 'usuario_id')).toBe(
      true,
    );
  });
});
describe('PlantaRespuestaDto', () => {
  it('debe permitir una especie asociada', () => {
    const respuesta = new PlantaRespuestaDto();
    respuesta.especie = { id: 1, nombre_comun: 'Monstera' };
    expect(respuesta.especie).toBeDefined();
  });

  it('debe permitir una especie nula', () => {
    const respuesta = new PlantaRespuestaDto();
    respuesta.especie = null;
    expect(respuesta.especie).toBeNull();
  });

  it('debe permitir un usuario asociado', () => {
    const respuesta = new PlantaRespuestaDto();
    respuesta.usuario = { id: 1, nombre: 'María' };
    expect(respuesta.usuario).toBeDefined();
  });

  it('debe permitir un usuario nulo', () => {
    const respuesta = new PlantaRespuestaDto();
    respuesta.usuario = null;
    expect(respuesta.usuario).toBeNull();
  });

  it('debe permitir una fecha de ingreso nula', () => {
    const respuesta = new PlantaRespuestaDto();
    respuesta.fecha_ingreso = null;
    expect(respuesta.fecha_ingreso).toBeNull();
  });
});
