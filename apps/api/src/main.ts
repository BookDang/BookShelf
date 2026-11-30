import { NestFactory } from "@nestjs/core";

import { AppModule } from "@/app.module.js";
import { configureApp } from "@/configure-app.js";

const DEFAULT_HOST = "127.0.0.1";
const DEFAULT_PORT = 4000;

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(AppModule);
  configureApp(app);
  await app.listen(
    Number(process.env.API_PORT ?? DEFAULT_PORT),
    process.env.API_HOST ?? DEFAULT_HOST,
  );
}

await bootstrap();
