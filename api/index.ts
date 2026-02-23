import { NestFactory } from '@nestjs/core';
import { ExpressAdapter } from '@nestjs/platform-express';
import { AppModule } from '../src/app.module';
import { setupApp } from '../src/main';
import express from 'express';

const server = express();

export const createNextServer = async (expressInstance: express.Express) => {
  const app = await NestFactory.create(
    AppModule,
    new ExpressAdapter(expressInstance),
  );

  await setupApp(app);
  await app.init(); // สำคัญมาก: Serverless ต้องใช้ init()
  return app;
};

// Handler สำหรับ Vercel
export default async (req: any, res: any) => {
  await createNextServer(server);
  server(req, res);
};