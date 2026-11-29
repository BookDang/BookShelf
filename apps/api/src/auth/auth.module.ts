import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";

import { Account } from "./entities/account.entity.js";
import { AuthToken } from "./entities/auth-token.entity.js";
import { Session } from "./entities/session.entity.js";

// Accounts, sessions and activation/reset tokens (overview 5.2). Services and
// controllers come with Sprint 1.
@Module({
  imports: [TypeOrmModule.forFeature([Account, Session, AuthToken])],
})
export class AuthModule {}
