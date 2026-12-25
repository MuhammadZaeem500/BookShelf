import { NestFactory } from '@nestjs/core';
import { json, urlencoded } from 'express';
import { AppModule } from './app.module';
import { ValidationPipe } from '@nestjs/common';

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(AppModule, { bodyParser: false });
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
  app.use(json({ limit: '3mb' }));
  app.use(urlencoded({ limit: '3mb', extended: true }));

  const allowedOrigins = [
    'https://booksshelf.me',
    'https://www.booksshelf.me',
    'https://bookshelf-itkezn.amplify.app',
    process.env.FRONTEND_URL,
    'http://localhost',
    'http://localhost:3000',
    'http://localhost:3001',
  ].filter((url): url is string => Boolean(url));

  app.enableCors({
    origin: (
      origin: string | undefined,
      callback: (err: Error | null, allow?: boolean) => void,
    ) => {
      const allowed =
        !origin ||
        allowedOrigins.includes(origin) ||
        /\.vercel\.app$/.test(origin);
      callback(null, allowed);
    },
    credentials: true,
    maxAge: 86400,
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

void bootstrap();
