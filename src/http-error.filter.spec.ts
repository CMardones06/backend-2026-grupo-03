import { HttpException, HttpStatus } from '@nestjs/common';
import { HttpErrorFilter, RespuestaError } from './http-error.filter';

describe('HttpErrorFilter', () => {
  let filter: HttpErrorFilter;
  let response: any;
  let host: any;

  beforeEach(() => {
    filter = new HttpErrorFilter();

    response = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn(),
    };

    host = {
      switchToHttp: jest.fn().mockReturnValue({
        getResponse: jest.fn().mockReturnValue(response),
      }),
    };
  });

  afterEach(() => {
    delete process.env.NODE_ENV;
  });

  it('debe responder 500 para una excepción desconocida', () => {
    filter.catch('error desconocido', host);

    expect(response.status).toHaveBeenCalledWith(500);
    expect(response.json).toHaveBeenCalledWith({
      error: {
        code: 'INTERNAL_ERROR',
        message: 'Ocurrió un error interno',
        details: [],
      },
    });
  });

  it.each([
    [HttpStatus.UNAUTHORIZED, 'UNAUTHORIZED'],
    [HttpStatus.FORBIDDEN, 'FORBIDDEN'],
    [HttpStatus.NOT_FOUND, 'RESOURCE_NOT_FOUND'],
    [HttpStatus.CONFLICT, 'CONFLICT_ERROR'],
    [HttpStatus.UNPROCESSABLE_ENTITY, 'UNPROCESSABLE_ENTITY'],
    [HttpStatus.TOO_MANY_REQUESTS, 'TOO_MANY_REQUESTS'],
    [HttpStatus.BAD_REQUEST, 'BAD_REQUEST'],
  ])('debe asignar el código predeterminado para HTTP %i', (status, code) => {
    filter.catch(new HttpException('Error de prueba', status), host);

    expect(response.status).toHaveBeenCalledWith(status);
    expect(response.json).toHaveBeenCalledWith({
      error: {
        code,
        message: 'Error de prueba',
        details: [],
      },
    });
  });

  it('debe procesar errores de validación con mensajes en arreglo', () => {
    const exception = new HttpException(
      {
        message: ['email debe ser válido', 'password es obligatorio'],
        error: 'Bad Request',
        statusCode: 400,
      },
      HttpStatus.BAD_REQUEST,
    );

    filter.catch(exception, host);

    expect(response.json).toHaveBeenCalledWith({
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Error en la validación de los datos enviados',
        details: ['email debe ser válido', 'password es obligatorio'],
      },
    });
  });

  it('debe respetar código, mensaje y detalles personalizados', () => {
    const exception = new HttpException(
      {
        code: 'CUSTOM_ERROR',
        message: 'Mensaje personalizado',
        details: ['detalle 1'],
      },
      HttpStatus.BAD_REQUEST,
    );

    filter.catch(exception, host);

    expect(response.json).toHaveBeenCalledWith({
      error: {
        code: 'CUSTOM_ERROR',
        message: 'Mensaje personalizado',
        details: ['detalle 1'],
      },
    });
  });

  it('debe utilizar error como código alternativo', () => {
    const exception = new HttpException(
      {
        error: 'CUSTOM_CODE',
        message: 'Mensaje',
      },
      HttpStatus.BAD_REQUEST,
    );

    filter.catch(exception, host);

    expect(response.json).toHaveBeenCalledWith({
      error: {
        code: 'CUSTOM_CODE',
        message: 'Mensaje',
        details: [],
      },
    });
  });

  it('debe procesar una respuesta HTTP de tipo string', () => {
    const exception = new HttpException(
      'Mensaje directo',
      HttpStatus.NOT_FOUND,
    );

    filter.catch(exception, host);

    expect(response.json).toHaveBeenCalledWith({
      error: {
        code: 'RESOURCE_NOT_FOUND',
        message: 'Mensaje directo',
        details: [],
      },
    });
  });

  it('debe mostrar el mensaje de Error en desarrollo', () => {
    process.env.NODE_ENV = 'development';

    filter.catch(new Error('Error interno de desarrollo'), host);

    expect(response.status).toHaveBeenCalledWith(500);
    expect(response.json).toHaveBeenCalledWith({
      error: {
        code: 'INTERNAL_ERROR',
        message: 'Error interno de desarrollo',
        details: [],
      },
    });
  });

  it('no debe mostrar el mensaje interno de Error en producción', () => {
    process.env.NODE_ENV = 'production';

    filter.catch(new Error('Información privada'), host);

    expect(response.json).toHaveBeenCalledWith({
      error: {
        code: 'INTERNAL_ERROR',
        message: 'Ocurrió un error interno',
        details: [],
      },
    });
  });

  it('debe documentar respuestas de error en Swagger', () => {
    const decorator = RespuestaError(
      400,
      'Error de validación',
      'VALIDATION_ERROR',
      'Datos inválidos',
      ['email inválido'],
    );

    expect(decorator).toBeDefined();
  });

  it('debe documentar detalles vacíos por defecto en Swagger', () => {
    const decorator = RespuestaError(
      500,
      'Error interno',
      'INTERNAL_ERROR',
      'Ocurrió un error interno',
    );

    expect(decorator).toBeDefined();
  });

  it('debe utilizar res.error cuando res.code está vacío', () => {
    const exception = new HttpException(
      {
        code: '',
        error: 'ALTERNATIVE_CODE',
        message: 'Mensaje alternativo',
      },
      HttpStatus.BAD_REQUEST,
    );

    filter.catch(exception, host);

    expect(response.json).toHaveBeenCalledWith({
      error: {
        code: 'ALTERNATIVE_CODE',
        message: 'Mensaje alternativo',
        details: [],
      },
    });
  });

  it('debe utilizar el código predeterminado cuando code y error están vacíos', () => {
    const exception = new HttpException(
      {
        code: '',
        error: '',
        message: 'Mensaje de prueba',
      },
      HttpStatus.BAD_REQUEST,
    );

    filter.catch(exception, host);

    expect(response.json).toHaveBeenCalledWith({
      error: {
        code: 'BAD_REQUEST',
        message: 'Mensaje de prueba',
        details: [],
      },
    });
  });

  it('debe utilizar exception.message cuando res.message está vacío', () => {
    const exception = new HttpException(
      {
        code: 'CUSTOM_ERROR',
        message: '',
      },
      HttpStatus.BAD_REQUEST,
    );

    filter.catch(exception, host);

    expect(response.json).toHaveBeenCalledWith({
      error: {
        code: 'CUSTOM_ERROR',
        message: exception.message,
        details: [],
      },
    });
  });

  it('debe utilizar exception.message cuando la respuesta HTTP no es string', () => {
    const exception = new HttpException(123, HttpStatus.BAD_REQUEST);

    filter.catch(exception, host);

    expect(response.json).toHaveBeenCalledWith({
      error: {
        code: 'BAD_REQUEST',
        message: exception.message,
        details: [],
      },
    });
  });
});
