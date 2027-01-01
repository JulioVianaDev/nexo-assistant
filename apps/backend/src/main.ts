import { NestFactory } from '@nestjs/core';
import {
  FastifyAdapter,
  NestFastifyApplication,
} from '@nestjs/platform-fastify';
import { AppModule } from './app.module';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { ValidationPipe } from '@nestjs/common';

import { RedisIoAdapter } from './modules/socket/socket.io.adapter';
import { TransformNestedKeysPipe } from './modules/common/global.pipe';
import { ConfigService } from '@nestjs/config';

async function bootstrap() {
  const app = await NestFactory.create<NestFastifyApplication>(
    AppModule,
    new FastifyAdapter(),
  );
  const configService = app.get(ConfigService);

  app.useGlobalPipes(
    new TransformNestedKeysPipe(),
    new ValidationPipe({
      transform: true,
    }),
  );
  const redisIoAdapter = new RedisIoAdapter(app, configService);

  await redisIoAdapter.connectToRedis();

  app.useWebSocketAdapter(redisIoAdapter);
  const config = new DocumentBuilder()
    .setTitle('Nexo Assist API')
    .setDescription('Chat do funcionário, console do analista e painel de agentes')
    .addServer('/v1')
    .addBearerAuth(
      {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
      },
      'access-token',
    )
    .setVersion('1.0')
    .build();
  const document = SwaggerModule.createDocument(
    app,
    config,
  );
  SwaggerModule.setup('/api', app, document);

  app.enableVersioning();
  app.enableCors({
    origin: '*',
  });

  const nestPort = configService.get<number>('nestPort', 8080);
  await app.listen(nestPort, '0.0.0.0');
}
bootstrap();