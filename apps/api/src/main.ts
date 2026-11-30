import { NestFactory } from "@nestjs/core";
import type { NestExpressApplication } from "@nestjs/platform-express";

import { AppModule } from "@/app.module.js";
import { AppLogger } from "@/common/logging/app.logger.js";
import { configureApp } from "@/configure-app.js";

const DEFAULT_HOST = "127.0.0.1";
const DEFAULT_PORT = 4000;

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    logger: new AppLogger(),
  });
  // Only the Next.js gateway on this machine may set X-Forwarded-For, so the
  // client IP in logs cannot be faked from outside (ADR-0004 section 3)
  app.set("trust proxy", "loopback");
  configureApp(app);
  await app.listen(
    Number(process.env.API_PORT ?? DEFAULT_PORT),
    process.env.API_HOST ?? DEFAULT_HOST,
  );
}

await bootstrap();
