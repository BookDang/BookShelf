import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";

import { OutboxEmail } from "./entities/outbox-email.entity.js";

// Sending email over SMTP through the outbox (overview 5.2, 11). The sending
// job comes with Sprint 1.
@Module({
  imports: [TypeOrmModule.forFeature([OutboxEmail])],
})
export class MailModule {}
