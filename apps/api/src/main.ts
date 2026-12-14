import 'reflect-metadata';
import {IntegrationController} from './integration/controller.js';
import { randomUUID } from 'node:crypto';
import { Module } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import type { NextFunction, Request, Response } from 'express';
import { HealthController, StoreController, PlatformController, ShopController, AiController } from './controllers.js';
import { Database } from './db.js';
import { Access } from './auth.js';
import { ApiErrors } from './errors.js';
import { CommerceController } from './commerce/controller.js';
import { AiCenterController,AiPlatformController } from './ai-platform/controller.js';
import { SaasPlatformController,SaasShopController } from './saas/controller.js';
import {assertProductionDatabase,assertProductionEnvironment} from './saas/runtime.js';

@Module({
  controllers: [...(process.env.ATELIER_LAB_TENANT ? [IntegrationController] : []),HealthController, StoreController, PlatformController, ShopController, AiController, CommerceController,
    AiCenterController,AiPlatformController,SaasPlatformController,SaasShopController],
  providers: [Database, Access],
})
class AppModule {}

async function main() {
  assertProductionEnvironment();
  if (!process.env.ATELIER_EDGE_SECRET || process.env.ATELIER_EDGE_SECRET.length < 32) {
    throw new Error('ATELIER_EDGE_SECRET must contain at least 32 characters.');
  }
  const app = await NestFactory.create<NestExpressApplication>(AppModule, { logger: false, bodyParser: false, abortOnError: false });
  app.disable('x-powered-by');
  app.use((_req: Request, res: Response, next: NextFunction) => {
    res.locals.requestId = randomUUID();
    res.set('Cache-Control','no-store');
    res.set('X-Request-Id',res.locals.requestId);
    res.set('X-Content-Type-Options','nosniff');
    next();
  });
  app.useBodyParser('json', { limit: '1500kb' });
  app.useGlobalFilters(new ApiErrors());
  app.enableShutdownHooks();
  try { await app.get(Database).assertRuntimeRole(); await assertProductionDatabase(app.get(Database)); }
  catch (error) { await app.close(); throw error; }
  const port = Number(process.env.ATELIER_API_PORT || 4310);
  await app.listen(port,'127.0.0.1');
  console.log(JSON.stringify({ event: 'api.ready', port }));
}
main().catch(() => { console.error(JSON.stringify({ event: 'api.start_failed' })); process.exitCode = 1; });
