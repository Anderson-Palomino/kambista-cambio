import { INestApplication, ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { configurarSwagger } from './shared/interfaces/configurar-swagger';
import { DomainErrorFilter } from './shared/interfaces/domain-error.filter';
import { TextoValidoPipe } from './shared/interfaces/texto-valido.pipe';

/** Configuración HTTP compartida por el servidor real y las pruebas de integración. */
export function configurarApp(app: INestApplication): void {
  const config = app.get(ConfigService);
  app.setGlobalPrefix('v1');
  app.enableCors({
    origin: config.getOrThrow<string[]>('CORS_ORIGINS'),
    exposedHeaders: ['Retry-After', 'X-Total-Count'],
  });
  app.useGlobalPipes(
    new TextoValidoPipe(),
    new ValidationPipe({ whitelist: true, transform: true }),
  );
  app.useGlobalFilters(new DomainErrorFilter());
  configurarSwagger(app);
}
