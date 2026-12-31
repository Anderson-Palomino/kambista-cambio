import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtModule, type JwtSignOptions } from '@nestjs/jwt';
import { MongooseModule } from '@nestjs/mongoose';
import { RelojSistema } from '../shared/infrastructure/reloj-sistema';
import { AsegurarAdmin } from './application/asegurar-admin';
import { IniciarSesion } from './application/iniciar-sesion';
import { RegistrarUsuario } from './application/registrar-usuario';
import {
  LIMITADOR_INTENTOS,
  PASSWORD_HASHER,
  TOKEN_SERVICE,
  USUARIO_REPOSITORY,
} from './auth.tokens';
import { BcryptHasher } from './infrastructure/bcrypt-hasher';
import { JwtTokenService } from './infrastructure/jwt-token.service';
import { LimitadorIntentosMemoria } from './infrastructure/limitador-intentos-memoria';
import { UsuarioMongoRepository } from './infrastructure/usuario-mongo.repository';
import { UsuarioModelo, UsuarioSchema } from './infrastructure/usuario.schema';
import { AuthController } from './interfaces/auth.controller';

/** Conecta cada puerto con su adaptador. Los casos de uso no saben que Nest existe. */
@Module({
  imports: [
    MongooseModule.forFeature([{ name: UsuarioModelo.name, schema: UsuarioSchema }]),
    JwtModule.registerAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        secret: config.getOrThrow<string>('JWT_SECRET'),
        signOptions: {
          algorithm: 'HS256',
          expiresIn: config.getOrThrow<string>('JWT_EXPIRES_IN') as JwtSignOptions['expiresIn'],
        },
        verifyOptions: { algorithms: ['HS256'] },
      }),
    }),
  ],
  controllers: [AuthController],
  providers: [
    { provide: USUARIO_REPOSITORY, useClass: UsuarioMongoRepository },
    { provide: PASSWORD_HASHER, useClass: BcryptHasher },
    { provide: TOKEN_SERVICE, useClass: JwtTokenService },
    {
      provide: LIMITADOR_INTENTOS,
      useFactory: () => new LimitadorIntentosMemoria(new RelojSistema()),
    },
    {
      provide: RegistrarUsuario,
      inject: [USUARIO_REPOSITORY, PASSWORD_HASHER],
      useFactory: (...puertos: ConstructorParameters<typeof RegistrarUsuario>) =>
        new RegistrarUsuario(...puertos),
    },
    {
      provide: IniciarSesion,
      inject: [USUARIO_REPOSITORY, PASSWORD_HASHER, TOKEN_SERVICE, LIMITADOR_INTENTOS],
      useFactory: (...puertos: ConstructorParameters<typeof IniciarSesion>) =>
        new IniciarSesion(...puertos),
    },
    {
      provide: AsegurarAdmin,
      inject: [USUARIO_REPOSITORY, PASSWORD_HASHER],
      useFactory: (...puertos: ConstructorParameters<typeof AsegurarAdmin>) =>
        new AsegurarAdmin(...puertos),
    },
  ],
  exports: [TOKEN_SERVICE, USUARIO_REPOSITORY, AsegurarAdmin],
})
export class AuthModule {}
