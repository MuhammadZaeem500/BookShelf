import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  const allowedOrigins = [
    'https://booksshelf.me',
    'https://www.booksshelf.me',
    process.env.FRONTEND_URL,
    'http://localhost',
    'http://localhost:3000',
    'http://localhost:3001',
  ].filter(Boolean);

  app.enableCors({
    origin: (origin, callback) => {
      const allowed =
        !origin ||
        allowedOrigins.includes(origin) ||
        /\.vercel\.app$/.test(origin);
      callback(null, allowed);
    },
    credentials: true,
  });

  process.on('unhandledRejection', (err) =>
    console.error('unhandledRejection:', err),
  );
  process.on('uncaughtException', (err) =>
    console.error('uncaughtException:', err),
  );
  process.on('exit', (code) => console.log('process exit code:', code));

  const port = process.env.PORT || 3000;
  console.log('Starting listener on port:', port);
  await app.listen(port);
}
bootstrap();