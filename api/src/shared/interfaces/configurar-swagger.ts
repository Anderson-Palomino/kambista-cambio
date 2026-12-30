import type { INestApplication } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';

/** Publica la interfaz en /docs y el esquema OpenAPI en /docs-json. */
export function configurarSwagger(app: INestApplication): void {
  const config = new DocumentBuilder()
    .setTitle('API de cambio de divisas')
    .setDescription(
      'Cambio de soles y dólares con el tipo de cambio de SUNAT. ' +
        'Para probar los endpoints protegidos, inicia sesión y pega el access_token en Authorize.',
    )
    .setVersion('1.0')
    .addBearerAuth()
    .build();
  SwaggerModule.setup('docs', app, () => SwaggerModule.createDocument(app, config));
}
