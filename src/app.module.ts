import { Module, OnModuleInit } from '@nestjs/common';
import { TypeOrmModule, InjectRepository } from '@nestjs/typeorm';
import { JwtModule } from '@nestjs/jwt';
import { Repository } from 'typeorm';
import * as argon2 from 'argon2';

import { Especie } from './schemas/entities/especie.entity';
import { Planta } from './schemas/entities/planta.entity';
import { RegistroRiego } from './schemas/entities/registro-riego.entity';
import { Usuario } from './schemas/entities/usuario.entity';
import { RefreshToken } from './schemas/entities/refresh-token.entity';
import { PasswordResetToken } from './schemas/entities/password-reset-token.entity';

import { PlantasController } from './controllers/plantas.controller';
import { EspeciesController } from './controllers/especies.controller';
import { RiegosController } from './controllers/riegos.controller';
import { UsuariosController } from './controllers/usuarios.controller';
import { AuthController } from './controllers/auth.controller';

import { PlantasService } from './services/plantas.service';
import { EspeciesService } from './services/especies.service';
import { RiegosService } from './services/riegos.service';
import { UsuariosService } from './services/usuarios.service';
import { AuthService } from './services/auth.service';

import { EspecieRepository } from './repositories/especie.repository';
import { PlantaRepository } from './repositories/planta.repository';
import { RegistroRiegoRepository } from './repositories/registro-riego.repository';
import { UsuarioRepository } from './repositories/usuario.repository';
import { RefreshTokenRepository } from './repositories/refresh-token.repository';
import { PasswordResetTokenRepository } from './repositories/password-reset-token.repository';

import { PasswordHasher } from './security/password.hasher';
import { TokenService } from './security/token.service';
import { JwtAuthGuard } from './security/jwt-auth.guard';
import { RolesGuard } from './security/roles.guard';

import { InitialSchema1793567794476 } from './migrations/1793567794476-InitialSchema';
import { AddAuthAndTokens1793567800000 } from './migrations/1793567800000-AddAuthAndTokens';

@Module({
  imports: [
    JwtModule.register({}),
    TypeOrmModule.forRoot({
      type: 'sqlite',
      database: process.env.DB_DATABASE || 'database.sqlite',
      entities: [
        Especie,
        Planta,
        RegistroRiego,
        Usuario,
        RefreshToken,
        PasswordResetToken,
      ],
      migrations: [InitialSchema1793567794476, AddAuthAndTokens1793567800000],
      migrationsRun: true,
      synchronize: false,
    }),
    TypeOrmModule.forFeature([
      Especie,
      Planta,
      RegistroRiego,
      Usuario,
      RefreshToken,
      PasswordResetToken,
    ]),
  ],
  controllers: [
    AuthController,
    PlantasController,
    EspeciesController,
    RiegosController,
    UsuariosController,
  ],
  providers: [
    AuthService,
    PlantasService,
    EspeciesService,
    RiegosService,
    UsuariosService,
    EspecieRepository,
    PlantaRepository,
    RegistroRiegoRepository,
    UsuarioRepository,
    RefreshTokenRepository,
    PasswordResetTokenRepository,
    PasswordHasher,
    TokenService,
    JwtAuthGuard,
    RolesGuard,
  ],
  exports: [
    UsuarioRepository,
    RefreshTokenRepository,
    PasswordResetTokenRepository,
    TokenService,
    JwtAuthGuard,
    RolesGuard,
  ],
})
export class AppModule implements OnModuleInit {
  constructor(
    @InjectRepository(Usuario)
    private readonly usuarioRepo: Repository<Usuario>,
  ) {}

  async onModuleInit() {
    const adminEmail = 'maria@example.com';
    const existeAdmin = await this.usuarioRepo.findOneBy({ email: adminEmail });

    if (!existeAdmin) {
      const adminPass = process.env.SEED_ADMIN_PASSWORD || 'AdminRiego2026!';
      const hash = await argon2.hash(adminPass, { type: argon2.argon2id });

      await this.usuarioRepo.save({
        nombre: 'Maria Paz',
        email: adminEmail,
        password_hash: hash,
        rol: 'admin',
        activo: true,
        token_version: 1,
      });
    }
  }
}
