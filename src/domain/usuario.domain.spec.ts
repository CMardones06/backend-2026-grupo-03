import { RolUsuario, UsuarioDomain } from './usuario.domain';

describe('UsuarioDomain', () => {
  const crearUsuario = () =>
    new UsuarioDomain(
      1,
      'María',
      'maria@example.com',
      RolUsuario.USER,
      true,
      'hash-seguro',
    );

  describe('constructor', () => {
    it('debe crear un usuario con datos válidos', () => {
      const usuario = crearUsuario();

      expect(usuario.id).toBe(1);
      expect(usuario.nombre).toBe('María');
      expect(usuario.email).toBe('maria@example.com');
      expect(usuario.rol).toBe(RolUsuario.USER);
      expect(usuario.activo).toBe(true);
      expect(usuario.password_hash).toBe('hash-seguro');
      expect(usuario.token_version).toBe(1);
      expect(usuario.plantas).toEqual([]);
    });

    it('debe normalizar el correo eliminando espacios y convirtiendo a minúsculas', () => {
      const usuario = new UsuarioDomain(
        null,
        'Usuario',
        '  MARIA@EXAMPLE.COM  ',
      );

      expect(usuario.email).toBe('maria@example.com');
    });

    it('debe permitir crear un usuario con rol admin', () => {
      const usuario = new UsuarioDomain(
        2,
        'Administrador',
        'admin@example.com',
        RolUsuario.ADMIN,
      );

      expect(usuario.rol).toBe(RolUsuario.ADMIN);
    });

    it('debe utilizar los valores predeterminados', () => {
      const usuario = new UsuarioDomain(null, 'Usuario', 'usuario@example.com');

      expect(usuario.rol).toBe(RolUsuario.USER);
      expect(usuario.activo).toBe(true);
      expect(usuario.password_hash).toBeNull();
      expect(usuario.token_version).toBe(1);
      expect(usuario.plantas).toEqual([]);
    });

    it('debe rechazar un nombre vacío', () => {
      expect(() => new UsuarioDomain(1, '', 'usuario@example.com')).toThrow(
        'El nombre del usuario debe tener al menos 2 caracteres',
      );
    });

    it('debe rechazar un nombre de un solo carácter', () => {
      expect(() => new UsuarioDomain(1, 'A', 'usuario@example.com')).toThrow(
        'El nombre del usuario debe tener al menos 2 caracteres',
      );
    });

    it('debe rechazar un nombre compuesto solo por espacios', () => {
      expect(() => new UsuarioDomain(1, '   ', 'usuario@example.com')).toThrow(
        'El nombre del usuario debe tener al menos 2 caracteres',
      );
    });

    it('debe rechazar un correo vacío', () => {
      expect(() => new UsuarioDomain(1, 'Usuario', '')).toThrow(
        'El correo electrónico no es válido',
      );
    });

    it('debe rechazar un correo sin arroba', () => {
      expect(
        () => new UsuarioDomain(1, 'Usuario', 'usuarioexample.com'),
      ).toThrow('El correo electrónico no es válido');
    });

    it('debe permitir recibir plantas asociadas', () => {
      const plantas = [{ id: 1 }, { id: 2 }];

      const usuario = new UsuarioDomain(
        1,
        'Usuario',
        'usuario@example.com',
        RolUsuario.USER,
        true,
        null,
        1,
        plantas,
      );

      expect(usuario.plantas).toBe(plantas);
    });
  });

  describe('puedeIniciarSesion', () => {
    it('debe permitir iniciar sesión si está activo y tiene contraseña', () => {
      const usuario = crearUsuario();

      expect(usuario.puedeIniciarSesion()).toBe(true);
    });

    it('debe impedir iniciar sesión si está inactivo', () => {
      const usuario = new UsuarioDomain(
        1,
        'Usuario',
        'usuario@example.com',
        RolUsuario.USER,
        false,
        'hash-seguro',
      );

      expect(usuario.puedeIniciarSesion()).toBe(false);
    });

    it('debe impedir iniciar sesión si no tiene contraseña', () => {
      const usuario = new UsuarioDomain(1, 'Usuario', 'usuario@example.com');

      expect(usuario.puedeIniciarSesion()).toBe(false);
    });
  });

  describe('actualizarDatos', () => {
    it('debe actualizar todos los datos permitidos', () => {
      const usuario = crearUsuario();

      usuario.actualizarDatos({
        nombre: 'Nuevo nombre',
        email: '  NUEVO@EXAMPLE.COM ',
        rol: RolUsuario.ADMIN,
        activo: false,
      });

      expect(usuario.nombre).toBe('Nuevo nombre');
      expect(usuario.email).toBe('nuevo@example.com');
      expect(usuario.rol).toBe(RolUsuario.ADMIN);
      expect(usuario.activo).toBe(false);
    });

    it('debe actualizar solamente el nombre', () => {
      const usuario = crearUsuario();

      usuario.actualizarDatos({ nombre: 'Pedro' });

      expect(usuario.nombre).toBe('Pedro');
      expect(usuario.email).toBe('maria@example.com');
    });

    it('debe normalizar el correo al actualizarlo', () => {
      const usuario = crearUsuario();

      usuario.actualizarDatos({ email: '  NUEVO@EXAMPLE.COM  ' });

      expect(usuario.email).toBe('nuevo@example.com');
    });

    it('debe rechazar una actualización con nombre inválido', () => {
      const usuario = crearUsuario();

      expect(() => usuario.actualizarDatos({ nombre: 'A' })).toThrow(
        'El nombre del usuario debe tener al menos 2 caracteres',
      );
    });

    it('debe rechazar una actualización con correo vacío', () => {
      const usuario = crearUsuario();

      expect(() => usuario.actualizarDatos({ email: '' })).toThrow(
        'El correo electrónico no es válido',
      );
    });

    it('debe rechazar una actualización con correo sin arroba', () => {
      const usuario = crearUsuario();

      expect(() =>
        usuario.actualizarDatos({ email: 'correoinvalido.com' }),
      ).toThrow('El correo electrónico no es válido');
    });

    it('debe conservar los datos cuando la actualización está vacía', () => {
      const usuario = crearUsuario();

      usuario.actualizarDatos({});

      expect(usuario.nombre).toBe('María');
      expect(usuario.email).toBe('maria@example.com');
      expect(usuario.rol).toBe(RolUsuario.USER);
      expect(usuario.activo).toBe(true);
    });
  });

  describe('cambiarPasswordEInvalidarSesiones', () => {
    it('debe cambiar la contraseña e incrementar la versión del token', () => {
      const usuario = crearUsuario();

      usuario.cambiarPasswordEInvalidarSesiones('nuevo-hash');

      expect(usuario.password_hash).toBe('nuevo-hash');
      expect(usuario.token_version).toBe(2);
    });

    it('debe incrementar la versión del token en cada cambio de contraseña', () => {
      const usuario = crearUsuario();

      usuario.cambiarPasswordEInvalidarSesiones('hash-2');
      usuario.cambiarPasswordEInvalidarSesiones('hash-3');

      expect(usuario.password_hash).toBe('hash-3');
      expect(usuario.token_version).toBe(3);
    });
  });
});
