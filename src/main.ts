import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { ValidationPipe, INestApplication } from '@nestjs/common';
import helmet from 'helmet';

// แยก Logic การ Setup ออกมาเพื่อให้เรียกใช้ได้จากหลายที่
export async function setupApp(app: INestApplication) {
  app.enableCors();
  app.use(helmet());
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );
}

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  await setupApp(app);
  // รันที่ Port 3000 หรือตามที่ Env กำหนด (สำหรับ Local)
  await app.listen(process.env.PORT ?? 3000);
}

// รัน bootstrap เฉพาะเมื่อรันตรงๆ (ไม่ใช่ตอนโดน Import ไปที่ Vercel)
if (require.main === module) {
  bootstrap();
}