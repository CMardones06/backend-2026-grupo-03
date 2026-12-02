import * as argon2 from 'argon2';
import { PasswordHasher } from './password.hasher';

describe('PasswordHasher', () => {
  let hasher: PasswordHasher;

  beforeEach(() => {
    hasher = new PasswordHasher();
  });

  describe('hashPassword', () => {
    it('debe generar un hash Argon2id válido', async () => {
      const hash = await hasher.hashPassword('ClaveSegura2026!');

      expect(hash).toContain('$argon2id$');
      await expect(argon2.verify(hash, 'ClaveSegura2026!')).resolves.toBe(true);
    });
  });

  describe('verifyPassword', () => {
    it('debe devolver true para una contraseña correcta', async () => {
      const hash = await hasher.hashPassword('ClaveSegura2026!');

      await expect(
        hasher.verifyPassword(hash, 'ClaveSegura2026!'),
      ).resolves.toBe(true);
    });

    it('debe devolver false para una contraseña incorrecta', async () => {
      const hash = await hasher.hashPassword('ClaveSegura2026!');

      await expect(hasher.verifyPassword(hash, 'OtraClave2026!')).resolves.toBe(
        false,
      );
    });

    it('debe devolver false cuando el hash está vacío', async () => {
      await expect(hasher.verifyPassword('', 'ClaveSegura2026!')).resolves.toBe(
        false,
      );
    });

    it('debe devolver false cuando Argon2 genera una excepción', async () => {
      await expect(
        hasher.verifyPassword('hash-invalido', 'ClaveSegura2026!'),
      ).resolves.toBe(false);
    });
  });

  describe('generateOpaqueToken', () => {
    it('debe generar un token hexadecimal de 96 caracteres', () => {
      const token = hasher.generateOpaqueToken();

      expect(token).toMatch(/^[a-f0-9]{96}$/);
    });

    it('debe generar tokens diferentes en llamadas sucesivas', () => {
      expect(hasher.generateOpaqueToken()).not.toBe(
        hasher.generateOpaqueToken(),
      );
    });
  });

  describe('hashToken', () => {
    it('debe generar el hash SHA-256 del token', () => {
      expect(hasher.hashToken('abc')).toBe(
        'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad',
      );
    });

    it('debe generar el mismo hash para el mismo token', () => {
      expect(hasher.hashToken('token-prueba')).toBe(
        hasher.hashToken('token-prueba'),
      );
    });
  });
});
