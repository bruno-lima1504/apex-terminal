import { NestFactory } from '@nestjs/core';
import { AppModule } from '@src/app.module.js';
import { env } from '@src/infra/env.js';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  await app.listen(env.PORT);
}
await bootstrap();
