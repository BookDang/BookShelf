import type { INestApplication } from "@nestjs/common";

// Shared by main.ts and the e2e tests so both run the app with the same settings
export function configureApp(app: INestApplication): void {
  app.setGlobalPrefix("api");
}
