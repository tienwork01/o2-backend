import {
  INestApplication, Logger,
  ValidationPipe,
} from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { MicroserviceOptions, Transport } from '@nestjs/microservices';
import { NestExpressApplication } from '@nestjs/platform-express';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { ValidationError } from 'class-validator';
import { red } from 'colorette';
import cookieParser from 'cookie-parser';
import express from 'express';
import { existsSync, readFileSync } from 'fs';
import { join } from 'path';
import 'module-alias/register';

import { Errors } from '@n-constants';
import { BaseException } from '@n-exceptions';

import { AppModule } from './app.module';
import { grpcClientFullOptions } from './grpc-client.options';
import { RedisAdapter } from './modules/clinic-service/redis.adapter';
// import { MemoryUsageInterceptor } from './interceptors/memory-usage.interceptor';

async function bootstrap() {
  const app: INestApplication = await NestFactory.create<NestExpressApplication>(AppModule);

  const port = process.env.PORT || 3000;

  app.connectMicroservice<MicroserviceOptions>({
    transport: Transport.REDIS,
    options: {
      port: parseInt(process.env.REDIS_PORT, 10) || 6379,
      host: process.env.REDIS_HOST,
    },
  });

  app.connectMicroservice<MicroserviceOptions>(grpcClientFullOptions);

  // eslint-disable-next-line @typescript-eslint/ban-ts-comment
  // @ts-ignore: Unreachable code error
  // eslint-disable-next-line no-extend-native, func-names
  BigInt.prototype.toJSON = function (): number {
    return Number(this.toString());
  };

  app.use(cookieParser());

  // Handle favicon.ico at root path (before global prefix)
  const faviconPath = join(process.cwd(), 'public', 'favicon.ico');
  app.getHttpAdapter().get('/favicon.ico', (req, res) => {
    if (existsSync(faviconPath)) {
      const favicon = readFileSync(faviconPath);
      res.setHeader('Content-Type', 'image/x-icon');
      res.send(favicon);
    } else {
      res.status(204).send();
    }
  });

  // Serve static files from public directory (for other static assets)
  app.use(express.static(join(__dirname, '..', 'public')));

  app.enableCors({
    credentials: true,
    origin: [
      'https://app.upcare.vn/',
      'http://localhost:5173',
      'https://o2skin.asia',
      'https://beta.o2skin.asia',
      'https://new.o2skin.asia',
      'https://ambassador.o2skin.asia',
      'https://ambassador.o2skin.vn'
    ],
  });

  const redisIoAdapter = new RedisAdapter(app);
  await redisIoAdapter.connectToRedis();
  app.useWebSocketAdapter(redisIoAdapter);

  const extractUniqueErrorMessages = (errors: ValidationError[]): string[] => {
    const uniqueMessages = new Set<string>();

    const extractMessages = (error: ValidationError) => {
      if (error.constraints) {
        Object.values(error.constraints).forEach((message) => uniqueMessages.add(message));
      }
      if (error.children && error.children.length > 0) {
        error.children.forEach(extractMessages);
      }
    };

    errors.forEach(extractMessages);
    return Array.from(uniqueMessages);
  };

  // app.useGlobalInterceptors(new MemoryUsageInterceptor());

  app.useGlobalPipes(
    new ValidationPipe({
      transform: true,
      whitelist: true,
      skipMissingProperties: true,
      exceptionFactory: (errors: ValidationError[]) => {
        const errorMessages = extractUniqueErrorMessages(errors);
        const validationErrFormat = {
          ...Errors.VALIDATION_ERROR,
          message: `${errorMessages.join('. ')}. <Ref: CO06>`,
        };
        return new BaseException(validationErrFormat);
      },
    }),
  );

  const globalPrefix = 'api/v1';
  app.setGlobalPrefix(globalPrefix);
  setupOpenApi(app);

  await app.startAllMicroservices();

  const server = app.getHttpServer();
  server.keepAliveTimeout = 65000;
  server.headersTimeout = 70000;

  await app.listen(port);
  Logger.log(
    `🚀 Application is running on: ${red(
      `http://localhost:${port}/${globalPrefix}`,
    )}`,
  );
  Logger.log(
    `🚀 Application Swagger is running on: ${red(
      `http://localhost:${port}/swagger`,
    )}`,
  );
}

function setupOpenApi(app: INestApplication) {
  const options = new DocumentBuilder()
    .setTitle('O2 SKIN API')
    .setDescription('NestJS application for O2 Skin Backend!')
    .setVersion('1.0')
    .addBearerAuth()
    .build();

  const document = SwaggerModule.createDocument(app, options);

  SwaggerModule.setup('swagger', app, document);
}

bootstrap();
