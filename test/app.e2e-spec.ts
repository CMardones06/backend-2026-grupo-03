import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import { getRepositoryToken } from '@nestjs/typeorm';
import request from 'supertest';
import { Repository } from 'typeorm';
import * as argon2 from 'argon2';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Usuario } from '../src/schemas/entities/usuario.entity';

describe('Flujos de autenticación y permisos (e2e)', () => {
  let app: INestApplication;
  let adminToken: string;
  let userToken: string;
  let tempDir: string;

  const password = 'E2EClaveSegura2026!';
  const nuevaPassword = 'NuevaClaveSegura2026!';

  const especie = {
    nombre_comun: 'Especie E2E',
    nombre_cientifico: 'Planta testensis',
    origen: 'Chile',
    descripcion: 'Registro creado durante pruebas automatizadas',
  };

  function obtenerRefreshToken(respuesta: {
    headers: { 'set-cookie'?: string[] };
  }): string {
    const cookies = respuesta.headers['set-cookie'] ?? [];
    const cookie = cookies.find((valor) => valor.startsWith('refresh_token='));

    if (!cookie) {
      throw new Error('No se recibió la cookie refresh_token');
    }

    const coincidencia = cookie.match(/refresh_token=([^;]+)/);

    if (!coincidencia) {
      throw new Error('No se pudo extraer el refresh token');
    }

    return decodeURIComponent(coincidencia[1]);
  }

  beforeAll(async () => {
    tempDir = mkdtempSync(join(tmpdir(), 'backend-e2e-'));

    process.env.DB_DATABASE = join(tempDir, 'e2e.sqlite');
    process.env.NODE_ENV = 'test';
    process.env.JWT_SECRET = 'clave-secreta-exclusiva-para-pruebas-e2e-2026';

    const { AppModule } = await import('../src/app.module');

    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    await app.init();

    const usuarioRepo = app.get<Repository<Usuario>>(
      getRepositoryToken(Usuario),
    );

    const passwordHash = await argon2.hash(password, {
      type: argon2.argon2id,
    });

    await usuarioRepo.save([
      {
        nombre: 'Administrador E2E',
        email: 'admin-e2e@example.com',
        password_hash: passwordHash,
        rol: 'admin',
        activo: true,
        token_version: 1,
      },
      {
        nombre: 'Usuario E2E',
        email: 'user-e2e@example.com',
        password_hash: passwordHash,
        rol: 'user',
        activo: true,
        token_version: 1,
      },
      {
        nombre: 'Recuperacion E2E',
        email: 'recovery-e2e@example.com',
        password_hash: passwordHash,
        rol: 'user',
        activo: true,
        token_version: 1,
      },
    ]);

    const adminLogin = await request(app.getHttpServer())
      .post('/auth/login')
      .send({
        email: 'admin-e2e@example.com',
        password,
      })
      .expect(200);

    adminToken = adminLogin.body.access_token;

    const userLogin = await request(app.getHttpServer())
      .post('/auth/login')
      .send({
        email: 'user-e2e@example.com',
        password,
      })
      .expect(200);

    userToken = userLogin.body.access_token;
  });

  afterAll(async () => {
    if (app) {
      await app.close();
    }

    if (tempDir) {
      rmSync(tempDir, { recursive: true, force: true });
    }
  });

  describe('Flujo de acceso, operación protegida y logout', () => {
    it('debe permitir iniciar sesión y acceder al perfil protegido', async () => {
      const login = await request(app.getHttpServer())
        .post('/auth/login')
        .send({
          email: 'recovery-e2e@example.com',
          password,
        })
        .expect(200);

      expect(login.body.access_token).toBeDefined();
      expect(login.body.token_type).toBe('Bearer');

      const refreshToken = obtenerRefreshToken(login);

      expect(refreshToken).toBeTruthy();

      await request(app.getHttpServer())
        .get('/auth/me')
        .set('Authorization', `Bearer ${login.body.access_token}`)
        .expect(200);
    });

    it('debe cerrar sesión y rechazar el refresh token revocado', async () => {
      const login = await request(app.getHttpServer())
        .post('/auth/login')
        .send({
          email: 'recovery-e2e@example.com',
          password,
        })
        .expect(200);

      const refreshToken = obtenerRefreshToken(login);

      await request(app.getHttpServer())
        .post('/auth/logout')
        .send({ refresh_token: refreshToken })
        .expect(200);

      await request(app.getHttpServer())
        .post('/auth/refresh')
        .send({ refresh_token: refreshToken })
        .expect(401);
    });
  });

  describe('Flujo de recuperación y restablecimiento de contraseña', () => {
    it('debe restablecer la contraseña, rechazar el segundo uso e invalidar sesiones anteriores', async () => {
      const loginAnterior = await request(app.getHttpServer())
        .post('/auth/login')
        .send({
          email: 'recovery-e2e@example.com',
          password,
        })
        .expect(200);

      const accessTokenAnterior = loginAnterior.body.access_token;
      const refreshTokenAnterior = obtenerRefreshToken(loginAnterior);

      const recuperacion = await request(app.getHttpServer())
        .post('/auth/forgot-password')
        .send({ email: 'recovery-e2e@example.com' })
        .expect(200);

      const resetToken = recuperacion.body.debug?.reset_token;

      expect(resetToken).toBeDefined();

      await request(app.getHttpServer())
        .post('/auth/reset-password')
        .send({
          token: resetToken,
          new_password: nuevaPassword,
        })
        .expect(200);

      await request(app.getHttpServer())
        .post('/auth/reset-password')
        .send({
          token: resetToken,
          new_password: nuevaPassword,
        })
        .expect(401);

      await request(app.getHttpServer())
        .post('/auth/login')
        .send({
          email: 'recovery-e2e@example.com',
          password,
        })
        .expect(401);

      const nuevoLogin = await request(app.getHttpServer())
        .post('/auth/login')
        .send({
          email: 'recovery-e2e@example.com',
          password: nuevaPassword,
        })
        .expect(200);

      expect(nuevoLogin.body.access_token).toBeDefined();

      await request(app.getHttpServer())
        .get('/auth/me')
        .set('Authorization', `Bearer ${accessTokenAnterior}`)
        .expect(401);

      await request(app.getHttpServer())
        .post('/auth/refresh')
        .send({ refresh_token: refreshTokenAnterior })
        .expect(401);
    });
  });

  describe('Permisos de especies', () => {
    it('debe rechazar la creación de especies sin autenticación', async () => {
      await request(app.getHttpServer())
        .post('/especies')
        .send(especie)
        .expect(401);
    });

    it('debe rechazar la creación de especies para un usuario sin rol admin', async () => {
      await request(app.getHttpServer())
        .post('/especies')
        .set('Authorization', `Bearer ${userToken}`)
        .send(especie)
        .expect(403);
    });

    it('debe permitir crear especies a un administrador autenticado', async () => {
      await request(app.getHttpServer())
        .post('/especies')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(especie)
        .expect(201);
    });
  });
});
