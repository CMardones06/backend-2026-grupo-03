import { RefreshTokenRepository } from './refresh-token.repository';

describe('RefreshTokenRepository', () => {
  let repository: RefreshTokenRepository;

  let orm: {
    create: jest.Mock;
    save: jest.Mock;
    findOne: jest.Mock;
    update: jest.Mock;
  };

  beforeEach(() => {
    orm = {
      create: jest.fn(),
      save: jest.fn(),
      findOne: jest.fn(),
      update: jest.fn(),
    };

    repository = new RefreshTokenRepository(orm as any);
  });

  describe('createAndSave', () => {
    it('debe crear y guardar un token activo con los datos recibidos', async () => {
      const datos = {
        usuario_id: 5,
        token_hash: 'hash-token-123',
        expires_at: new Date('2027-01-01T00:00:00.000Z'),
      };

      const tokenCreado = {
        id: 1,
        ...datos,
        revoked: false,
        replaced_by_hash: null,
      };

      orm.create.mockReturnValue(tokenCreado);
      orm.save.mockResolvedValue(tokenCreado);

      const resultado = await repository.createAndSave(datos);

      expect(orm.create).toHaveBeenCalledWith({
        ...datos,
        revoked: false,
        replaced_by_hash: null,
      });
      expect(orm.save).toHaveBeenCalledWith(tokenCreado);
      expect(resultado).toEqual(tokenCreado);
    });
  });

  describe('findByTokenHash', () => {
    it('debe buscar el token por hash incluyendo la relación usuario', async () => {
      const token = {
        id: 1,
        usuario_id: 5,
        token_hash: 'hash-token-123',
        usuario: { id: 5, email: 'usuario@test.com' },
      };

      orm.findOne.mockResolvedValue(token);

      const resultado = await repository.findByTokenHash('hash-token-123');

      expect(orm.findOne).toHaveBeenCalledWith({
        where: { token_hash: 'hash-token-123' },
        relations: { usuario: true },
      });
      expect(resultado).toEqual(token);
    });

    it('debe devolver null cuando el hash no existe', async () => {
      orm.findOne.mockResolvedValue(null);

      const resultado = await repository.findByTokenHash('hash-inexistente');

      expect(resultado).toBeNull();
    });
  });

  describe('revokeToken', () => {
    it('debe revocar el token y registrar el hash de reemplazo', async () => {
      orm.update.mockResolvedValue({ affected: 1 });

      await repository.revokeToken(10, 'nuevo-hash');

      expect(orm.update).toHaveBeenCalledWith(10, {
        revoked: true,
        replaced_by_hash: 'nuevo-hash',
      });
    });

    it('debe revocar el token y dejar el reemplazo en null si no se indica', async () => {
      orm.update.mockResolvedValue({ affected: 1 });

      await repository.revokeToken(10);

      expect(orm.update).toHaveBeenCalledWith(10, {
        revoked: true,
        replaced_by_hash: null,
      });
    });
  });

  describe('revokeAllForUser', () => {
    it('debe revocar todos los tokens activos del usuario', async () => {
      orm.update.mockResolvedValue({ affected: 3 });

      await repository.revokeAllForUser(5);

      expect(orm.update).toHaveBeenCalledWith(
        { usuario_id: 5, revoked: false },
        { revoked: true },
      );
    });
  });
});
