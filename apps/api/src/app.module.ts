import { Module } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";

import { AuthModule } from "@/auth/auth.module.js";
import { CommonModule } from "@/common/common.module.js";
import { DatabaseModule } from "@/database/database.module.js";
import { MailModule } from "@/mail/mail.module.js";

@Module({
  imports: [
    // Reads apps/api/.env locally; servers set real environment variables (NFR-06-06)
    ConfigModule.forRoot({ isGlobal: true }),
    DatabaseModule,
    CommonModule,
    AuthModule,
    MailModule,
  ],
})
export class AppModule {}
