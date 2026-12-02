import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { EspecieRepository } from '../src/repositories/especie.repository';
import { PlantaRepository } from '../src/repositories/planta.repository';
import { RegistroRiegoRepository } from '../src/repositories/registro-riego.repository';
import { UsuarioRepository } from '../src/repositories/usuario.repository';
import { RefreshTokenRepository } from '../src/repositories/refresh-token.repository';
import { PasswordResetTokenRepository } from '../src/repositories/password-reset-token.repository';

import { EspecieDomain } from '../src/domain/especie.domain';
import { PlantaDomain, EstadoSalud } from '../src/domain/planta.domain';
import { RegistroRiegoDomain } from '../src/domain/registro-riego.domain';
import { UsuarioDomain } from '../src/domain/usuario.domain';

describe('Integración de persistencia con SQLite real', () => {
  let app: INestApplication;
  let tempDir: string;

  let especieRepository: EspecieRepository;
  let plantaRepository: PlantaRepository;
  let riegoRepository: RegistroRiegoRepository;
  let usuarioRepository: UsuarioRepository;
  let refreshTokenRepository: RefreshTokenRepository;
  let passwordResetTokenRepository: PasswordResetTokenRepository;

  let secuencia = 0;

  async function crearUsuario(): Promise<UsuarioDomain> {
    secuencia++;

    return usuarioRepository.save(
      new UsuarioDomain(
        null,
        `Usuario Integracion ${secuencia}`,
        `integracion${secuencia}@example.com`,
        'user',
        true,
        'hash-prueba-integracion',
        1,
      ),
    );
  }

  beforeAll(async () => {
    tempDir = mkdtempSync(join(tmpdir(), 'backend-integration-'));

    process.env.DB_DATABASE = join(tempDir, 'integration.sqlite');
    process.env.NODE_ENV = 'test';
    process.env.JWT_SECRET =
      'clave-secreta-exclusiva-para-pruebas-integracion-2026';

    const { AppModule } = await import('../src/app.module');

    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    await app.init();

    especieRepository = app.get(EspecieRepository);
    plantaRepository = app.get(PlantaRepository);
    riegoRepository = app.get(RegistroRiegoRepository);
    usuarioRepository = app.get(UsuarioRepository);
    refreshTokenRepository = app.get(RefreshTokenRepository);
    passwordResetTokenRepository = app.get(PasswordResetTokenRepository);
  });

  afterAll(async () => {
    if (app) {
      await app.close();
    }

    if (tempDir) {
      rmSync(tempDir, { recursive: true, force: true });
    }
  });

  it('debe guardar y recuperar una especie desde SQLite', async () => {
    const especie = await especieRepository.save(
      new EspecieDomain(
        null,
        'Monstera integración',
        'Monstera deliciosa',
        'América Central',
        'Especie creada durante una prueba de integración',
      ),
    );

    expect(especie.id).toBeDefined();

    const recuperada = await especieRepository.findById(especie.id!);

    expect(recuperada).not.toBeNull();
    expect(recuperada?.nombre_comun).toBe('Monstera integración');
    expect(recuperada?.nombre_cientifico).toBe('Monstera deliciosa');
  });

  it('debe guardar una planta y recuperar sus relaciones con especie y usuario', async () => {
    const especie = await especieRepository.save(
      new EspecieDomain(
        null,
        'Helecho integración',
        'Pteridium aquilinum',
        'Chile',
      ),
    );

    const usuario = await crearUsuario();

    const planta = await plantaRepository.save(
      new PlantaDomain(
        null,
        'Helecho del patio',
        'Patio',
        EstadoSalud.SALUDABLE,
        '2026-01-10',
        especie.id,
        usuario.id,
      ),
    );

    const recuperada = await plantaRepository.findByIdWithRelations(planta.id!);

    expect(recuperada).not.toBeNull();
    expect(recuperada?.apodo).toBe('Helecho del patio');
    expect(recuperada?.especie?.id).toBe(especie.id);
    expect(recuperada?.usuario?.id).toBe(usuario.id);
  });

  it('debe guardar un riego y recuperar su relación con la planta', async () => {
    const especie = await especieRepository.save(
      new EspecieDomain(
        null,
        'Cactus integración',
        'Cactaceae test',
        'América',
      ),
    );

    const usuario = await crearUsuario();

    const planta = await plantaRepository.save(
      new PlantaDomain(
        null,
        'Cactus pequeño',
        'Ventana',
        EstadoSalud.SALUDABLE,
        null,
        especie.id,
        usuario.id,
      ),
    );

    const riego = await riegoRepository.save(
      new RegistroRiegoDomain(
        null,
        planta.id!,
        250,
        new Date(Date.now() - 60000),
        'Riego de integración',
      ),
    );

    const recuperado = await riegoRepository.findByIdWithRelations(riego.id!);

    expect(recuperado).not.toBeNull();
    expect(recuperado?.cantidad_ml).toBe(250);
    expect(recuperado?.observaciones).toBe('Riego de integración');
    expect(recuperado?.planta?.id).toBe(planta.id);
  });

  it('debe persistir un refresh token y permitir revocarlo', async () => {
    const usuario = await crearUsuario();

    const token = await refreshTokenRepository.createAndSave({
      usuario_id: usuario.id!,
      token_hash: 'refresh-hash-integracion-001',
      expires_at: new Date(Date.now() + 3600000),
    });

    expect(token.id).toBeDefined();
    expect(token.revoked).toBe(false);

    const recuperado = await refreshTokenRepository.findByTokenHash(
      'refresh-hash-integracion-001',
    );

    expect(recuperado).not.toBeNull();
    expect(recuperado?.usuario?.id).toBe(usuario.id);

    await refreshTokenRepository.revokeToken(token.id);

    const revocado = await refreshTokenRepository.findByTokenHash(
      'refresh-hash-integracion-001',
    );

    expect(revocado?.revoked).toBe(true);
  });

  it('debe persistir un token de recuperación y marcarlo como utilizado', async () => {
    const usuario = await crearUsuario();

    const token = await passwordResetTokenRepository.createAndSave({
      jti: 'reset-integracion-001',
      usuario_id: usuario.id!,
      expires_at: new Date(Date.now() + 3600000),
    });

    expect(token.id).toBeDefined();
    expect(token.used).toBe(false);

    const recuperado = await passwordResetTokenRepository.findByJti(
      'reset-integracion-001',
    );

    expect(recuperado).not.toBeNull();
    expect(recuperado?.usuario?.id).toBe(usuario.id);

    await passwordResetTokenRepository.markAsUsed(token.id);

    const utilizado = await passwordResetTokenRepository.findByJti(
      'reset-integracion-001',
    );

    expect(utilizado?.used).toBe(true);
  });

  it('debe guardar un usuario y buscarlo por correo normalizado', async () => {
    const usuario = await usuarioRepository.save(
      new UsuarioDomain(
        null,
        'Usuario Correo Integración',
        '  PRUEBA-INTEGRACION@EXAMPLE.COM  ',
        'user',
        true,
        'hash-prueba',
        1,
      ),
    );

    expect(usuario.email).toBe('prueba-integracion@example.com');

    const recuperado = await usuarioRepository.findByEmail(
      '  PRUEBA-INTEGRACION@EXAMPLE.COM  ',
    );

    expect(recuperado).not.toBeNull();
    expect(recuperado?.id).toBe(usuario.id);
    expect(recuperado?.email).toBe('prueba-integracion@example.com');
  });
});
