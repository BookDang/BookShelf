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

import { OUTBOX_EMAIL_STATUS, type OutboxEmailStatus } from "@bookshelf/shared";

import { Account } from "@/auth/entities/account.entity.js";
import { isOneOf } from "@/database/sql-check.js";

// docs/architecture/database.md section 4.5 (transactional outbox, overview 11)
@Entity("outbox_emails")
@Check("ck_outbox_emails_status", isOneOf("status", OUTBOX_EMAIL_STATUS))
// The body may hold a usable activation or reset link, so it must be cleared
// once the email is sent or given up on
@Check(
  "ck_outbox_emails_body_cleared",
  `"status" = '${OUTBOX_EMAIL_STATUS.PENDING}' OR "body" IS NULL`,
)
@Index("idx_outbox_emails_pending", ["nextAttemptAt"], {
  where: `"status" = '${OUTBOX_EMAIL_STATUS.PENDING}'`,
})
export class OutboxEmail {
  @PrimaryGeneratedColumn("identity", { generatedIdentity: "ALWAYS" })
  id: number;

  @Column({ type: "integer", nullable: true })
  accountId: number | null;

  @ManyToOne(() => Account, { onDelete: "RESTRICT", nullable: true })
  @JoinColumn()
  account: Relation<Account> | null;

  @Column({ type: "varchar", length: 254 })
  recipientEmail: string;

  @Column({ type: "varchar", length: 255 })
  subject: string;

  @Column({ type: "text", nullable: true })
  body: string | null;

  @Column({ type: "varchar", length: 20, default: OUTBOX_EMAIL_STATUS.PENDING })
  status: OutboxEmailStatus;

  // Sends so far: the first one plus 3 retries within 30 minutes (NFR-04-05)
  @Column({ type: "smallint", default: 0 })
  attemptCount: number;

  @Column({ type: "timestamptz", default: () => "now()" })
  nextAttemptAt: Date;

  @Column({ type: "varchar", length: 1000, nullable: true })
  lastError: string | null;

  @CreateDateColumn({ type: "timestamptz" })
  createdAt: Date;

  @Column({ type: "timestamptz", nullable: true })
  sentAt: Date | null;
}
