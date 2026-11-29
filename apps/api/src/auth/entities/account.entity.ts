import {
  Check,
  Column,
  CreateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
  VersionColumn,
} from "typeorm";

import { ACCOUNT_STATUS, type AccountStatus, ROLE, type Role } from "@bookshelf/shared";

import { isOneOf } from "@/database/sql-check.js";

// docs/architecture/database.md section 4.1
@Entity("accounts")
@Check("ck_accounts_email_lowercase", `"email" = lower("email")`)
@Check("ck_accounts_role", isOneOf("role", ROLE))
@Check("ck_accounts_status", isOneOf("status", ACCOUNT_STATUS))
@Check("ck_accounts_staff_full_name", `"role" = '${ROLE.MEMBER}' OR "full_name" IS NOT NULL`)
@Check(
  "ck_accounts_active_password",
  `"status" <> '${ACCOUNT_STATUS.ACTIVE}' OR "password_hash" IS NOT NULL`,
)
export class Account {
  @PrimaryGeneratedColumn("identity", { generatedIdentity: "ALWAYS" })
  id: number;

  // Stored in lowercase (DB4)
  @Column({ type: "varchar", length: 254, unique: true })
  email: string;

  // Staff only; member accounts show the name of the linked member profile
  @Column({ type: "varchar", length: 100, nullable: true })
  fullName: string | null;

  @Column({ type: "varchar", length: 20 })
  role: Role;

  @Column({ type: "varchar", length: 20, default: ACCOUNT_STATUS.PENDING_ACTIVATION })
  status: AccountStatus;

  // Argon2id hash; empty until the user activates the account (BR-01-11)
  @Column({ type: "varchar", length: 255, nullable: true })
  passwordHash: string | null;

  @Column({ type: "timestamptz", nullable: true })
  activatedAt: Date | null;

  // NFR-05-03: 5 failures within 15 minutes block sign-in for 15 minutes
  @Column({ type: "smallint", default: 0 })
  failedLoginCount: number;

  @Column({ type: "timestamptz", nullable: true })
  firstFailedLoginAt: Date | null;

  @Column({ type: "timestamptz", nullable: true })
  loginBlockedUntil: Date | null;

  @CreateDateColumn({ type: "timestamptz" })
  createdAt: Date;

  @UpdateDateColumn({ type: "timestamptz" })
  updatedAt: Date;

  @VersionColumn()
  version: number;
}
