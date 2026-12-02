import { PasswordResetTokenRepository } from './password-reset-token.repository';

describe('PasswordResetTokenRepository', () => {
  let repository: PasswordResetTokenRepository;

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

    repository = new PasswordResetTokenRepository(orm as any);
  });

  describe('createAndSave', () => {
    it('debe crear y guardar un token de recuperación pendiente', async () => {
      const datos = {
        jti: 'jti-recuperacion-123',
        usuario_id: 5,
        expires_at: new Date('2027-01-01T00:00:00.000Z'),
      };

      const recordCreado = {
        id: 1,
        ...datos,
        used: false,
      };

      orm.create.mockReturnValue(recordCreado);
      orm.save.mockResolvedValue(recordCreado);

      const resultado = await repository.createAndSave(datos);

      expect(orm.create).toHaveBeenCalledWith({
        ...datos,
        used: false,
      });
      expect(orm.save).toHaveBeenCalledWith(recordCreado);
      expect(resultado).toEqual(recordCreado);
    });
  });

  describe('findByJti', () => {
    it('debe buscar el token por jti incluyendo la relación usuario', async () => {
      const token = {
        id: 1,
        jti: 'jti-recuperacion-123',
        usuario_id: 5,
        usuario: { id: 5, email: 'usuario@test.com' },
      };

      orm.findOne.mockResolvedValue(token);

      const resultado = await repository.findByJti('jti-recuperacion-123');

      expect(orm.findOne).toHaveBeenCalledWith({
        where: { jti: 'jti-recuperacion-123' },
        relations: { usuario: true },
      });
      expect(resultado).toEqual(token);
    });

    it('debe devolver null cuando el jti no existe', async () => {
      orm.findOne.mockResolvedValue(null);

      const resultado = await repository.findByJti('jti-inexistente');

      expect(resultado).toBeNull();
    });
  });

  describe('markAsUsed', () => {
    it('debe marcar el token indicado como utilizado', async () => {
      orm.update.mockResolvedValue({ affected: 1 });

      await repository.markAsUsed(10);

      expect(orm.update).toHaveBeenCalledWith(10, { used: true });
    });
  });

  describe('invalidatePendingForUser', () => {
    it('debe invalidar todos los tokens pendientes del usuario', async () => {
      orm.update.mockResolvedValue({ affected: 3 });

      await repository.invalidatePendingForUser(5);

      expect(orm.update).toHaveBeenCalledWith(
        { usuario_id: 5, used: false },
        { used: true },
      );
    });
  });
});
