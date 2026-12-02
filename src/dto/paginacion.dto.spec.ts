import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';
import { PaginacionDto } from './paginacion.dto';

describe('PaginacionDto', () => {
  it('debe establecer los valores predeterminados', () => {
    const dto = plainToInstance(PaginacionDto, {});

    expect(dto.page).toBe(1);
    expect(dto.limit).toBe(10);
    expect(validateSync(dto)).toHaveLength(0);
  });

  it('debe convertir los valores recibidos a números', () => {
    const dto = plainToInstance(PaginacionDto, {
      page: '2',
      limit: '20',
    });

    expect(dto.page).toBe(2);
    expect(dto.limit).toBe(20);
    expect(validateSync(dto)).toHaveLength(0);
  });

  it('debe aceptar los límites mínimos', () => {
    const dto = plainToInstance(PaginacionDto, {
      page: 1,
      limit: 1,
    });

    expect(validateSync(dto)).toHaveLength(0);
  });

  it('debe aceptar el límite máximo de registros', () => {
    const dto = plainToInstance(PaginacionDto, {
      page: 100,
      limit: 100,
    });

    expect(validateSync(dto)).toHaveLength(0);
  });

  it('debe rechazar valores menores que uno', () => {
    const dto = plainToInstance(PaginacionDto, {
      page: 0,
      limit: 0,
    });

    expect(validateSync(dto).length).toBeGreaterThan(0);
  });

  it('debe rechazar un límite superior a 100', () => {
    const dto = plainToInstance(PaginacionDto, {
      page: 1,
      limit: 101,
    });

    expect(validateSync(dto).length).toBeGreaterThan(0);
  });

  it('debe rechazar valores que no sean enteros', () => {
    const dto = plainToInstance(PaginacionDto, {
      page: 1.5,
      limit: 10.5,
    });

    expect(validateSync(dto).length).toBeGreaterThan(0);
  });
});
