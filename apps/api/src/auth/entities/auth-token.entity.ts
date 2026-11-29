import {
  Check,
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  type Relation,
} from "typeorm";

import { AUTH_TOKEN_PURPOSE, type AuthTokenPurpose } from "@bookshelf/shared";

import { Account } from "@/auth/entities/account.entity.js";
import { isOneOf } from "@/database/sql-check.js";

// docs/architecture/database.md section 4.3
@Entity("auth_tokens")
@Check("ck_auth_tokens_purpose", isOneOf("purpose", AUTH_TOKEN_PURPOSE))
// At most one usable token per account and purpose: a new token needs the old
// one revoked first (NFR-05-05)
@Index("uq_auth_tokens_active", ["accountId", "purpose"], {
  unique: true,
  where: `"used_at" IS NULL AND "revoked_at" IS NULL`,
})
export class AuthToken {
  @PrimaryGeneratedColumn("identity", { generatedIdentity: "ALWAYS" })
  id: number;

  @Column({ type: "integer" })
  accountId: number;

  @ManyToOne(() => Account, { onDelete: "RESTRICT" })
  @JoinColumn()
  account: Relation<Account>;

  @Column({ type: "varchar", length: 20 })
  purpose: AuthTokenPurpose;

  // Only the hash is stored; the token itself is in the emailed link
  @Column({ type: "varchar", length: 64, unique: true })
  tokenHash: string;

  @CreateDateColumn({ type: "timestamptz" })
  createdAt: Date;

  @Column({ type: "timestamptz" })
  expiresAt: Date;

  @Column({ type: "timestamptz", nullable: true })
  usedAt: Date | null;

  // Set when a newer token is issued or the email changes (BR-01-14)
  @Column({ type: "timestamptz", nullable: true })
  revokedAt: Date | null;
}
