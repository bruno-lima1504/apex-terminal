import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from '@src/app.module.js';
import { env } from '@src/infra/env.js';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  const swaggerConfig = new DocumentBuilder()
    .setTitle('Apex Terminal — Reservations API')
    .setDescription(
      'Reservations of boarding slots, VIP lounges and ground services. ' +
        'Sign in with POST /auth/login and use the access token as Bearer.',
    )
    .setVersion('1.0')
    .addBearerAuth()
    .build();
  SwaggerModule.setup('docs', app, () =>
    SwaggerModule.createDocument(app, swaggerConfig),
  );

  await app.listen(env.PORT);
}
await bootstrap();
