import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  type Relation,
} from "typeorm";

import { Account } from "@/auth/entities/account.entity.js";

// docs/architecture/database.md section 4.4. The app account may only insert
// and read rows (NFR-05-08).
@Entity("audit_logs")
@Index("idx_audit_logs_entity", ["entityType", "entityId"])
export class AuditLog {
  @PrimaryGeneratedColumn("identity", { generatedIdentity: "ALWAYS" })
  id: number;

  // Empty for the operator tool and for failed sign-ins with an unknown email
  @Column({ type: "integer", nullable: true })
  actorAccountId: number | null;

  @ManyToOne(() => Account, { onDelete: "RESTRICT", nullable: true })
  @JoinColumn()
  actorAccount: Relation<Account> | null;

  // UPPER_SNAKE_CASE action code, e.g. ACCOUNT_LOCKED
  @Column({ type: "varchar", length: 50 })
  action: string;

  // Table name of the object, e.g. accounts
  @Column({ type: "varchar", length: 50 })
  entityType: string;

  @Column({ type: "integer", nullable: true })
  entityId: number | null;

  // Never holds passwords, hashes or tokens (NFR-09-02)
  @Column({ type: "jsonb", nullable: true })
  oldValue: unknown;

  @Column({ type: "jsonb", nullable: true })
  newValue: unknown;

  @Index()
  @CreateDateColumn({ type: "timestamptz" })
  createdAt: Date;
}
