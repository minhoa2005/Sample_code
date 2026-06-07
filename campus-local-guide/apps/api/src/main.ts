import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // Global prefix
  app.setGlobalPrefix('api/v1');

  // CORS
  app.enableCors({
    origin: [
      'http://localhost:3001', // admin-web
      'http://localhost:3002', // vendor-portal
      'http://localhost:8081', // mobile dev
    ],
    credentials: true,
  });

  // Validation
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      transformOptions: { enableImplicitConversion: true },
    }),
  );

  // Swagger
  const config = new DocumentBuilder()
    .setTitle('Campus Local Guide API')
    .setDescription('API for Campus Local Guide — hyperlocal location discovery')
    .setVersion('1.0')
    .addBearerAuth()
    .addTag('auth', 'Authentication & profile')
    .addTag('locations', 'Location CRUD & search')
    .addTag('reviews', 'Reviews & replies')
    .addTag('bookmarks', 'User bookmarks')
    .addTag('claims', 'Ownership claims')
    .addTag('products', 'Vendor products')
    .addTag('reports', 'Community reports')
    .addTag('disputes', 'Disputes & duplicate resolution')
    .addTag('notifications', 'In-app notifications')
    .addTag('admin', 'Admin management')
    .addTag('trust', 'Trust & reputation')
    .build();
  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('docs', app, document);

  const port = process.env.PORT || 3000;
  await app.listen(port);
  console.log(`🚀 Campus Local Guide API running on http://localhost:${port}`);
  console.log(`📚 Swagger docs at http://localhost:${port}/docs`);
}
bootstrap();
