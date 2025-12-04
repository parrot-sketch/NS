import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import helmet from 'helmet';
const compression = require('compression');
const cookieParser = require('cookie-parser');
import { AppModule } from './app.module';
import { LoggerService } from './infrastructure/logger/logger.service';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, {
    logger: new LoggerService(),
  });

  const configService = app.get(ConfigService);
  const port = parseInt(process.env.PORT || '3001', 10);

  // Security middleware
  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          styleSrc: ["'self'", "'unsafe-inline'"],
          scriptSrc: ["'self'"],
          imgSrc: ["'self'", 'data:', 'https:'],
          connectSrc: ["'self'"],
          fontSrc: ["'self'"],
          objectSrc: ["'none'"],
          mediaSrc: ["'self'"],
          frameSrc: ["'none'"],
        },
      },
      hsts: {
        maxAge: 31536000,
        includeSubDomains: true,
        preload: true,
      },
      noSniff: true,
      referrerPolicy: { policy: 'same-origin' },
    }),
  );

  // Compression
  app.use(compression());

  // Cookie parser
  app.use(cookieParser());

  // CORS - must be configured before other middleware
  app.enableCors({
    origin: (origin, callback) => {
      const allowedOrigins = configService.get('CORS_ORIGINS')?.split(',') || [];
      // Allow requests with no origin (like mobile apps or curl requests)
      if (!origin) {
        callback(null, true);
        return;
      }
      // Check if origin is allowed
      if (allowedOrigins.includes(origin)) {
        callback(null, true);
      } else {
        // In development, allow localhost origins
        if (process.env.NODE_ENV !== 'production' && origin.includes('localhost')) {
          callback(null, true);
        } else {
          callback(new Error('Not allowed by CORS'));
        }
      }
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
    preflightContinue: false,
    optionsSuccessStatus: 204,
  });

  // Global prefix
  const apiPrefix = configService.get('API_PREFIX') || 'api';
  app.setGlobalPrefix(apiPrefix);

  // Global validation pipe
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      transformOptions: {
        enableImplicitConversion: true,
      },
    }),
  );

  // Swagger documentation
  if (process.env.NODE_ENV !== 'production') {
    const config = new DocumentBuilder()
      .setTitle('BKG-Stock API')
      .setDescription('Enterprise-grade BKG-Stock System API')
      .setVersion('1.0')
      .addTag('auth', 'Authentication endpoints')
      .addTag('products', 'Product management')
      .addTag('inventory', 'Inventory operations')
      .addTag('orders', 'Order management')
      .addTag('suppliers', 'Supplier management')
      .addTag('customers', 'Customer management')
      .addTag('patients', 'Patient management (HIMS)')
      .addTag('analytics', 'Analytics and reporting')
      .addBearerAuth()
      .build();

    const document = SwaggerModule.createDocument(app, config);
    SwaggerModule.setup('api-docs', app, document);
  }

  // Health check
  app.getHttpAdapter().get('/health', (req, res) => {
    res.json({
      status: 'healthy',
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
      environment: process.env.NODE_ENV,
    });
  });

  await app.listen(port, '0.0.0.0');

  console.log(`
    ╔════════════════════════════════════════════════════════╗
    ║                                                        ║
    ║   📦 BKG-Stock - Backend                               ║
    ║                                                        ║
    ║   🚀 Server running on: http://localhost:${port}       ║
    ║   📚 API Documentation: http://localhost:${port}/api-docs ║
    ║   🔐 Environment: ${process.env.NODE_ENV}                    ║
    ║                                                        ║
    ╚════════════════════════════════════════════════════════╝
  `);
}

bootstrap();
