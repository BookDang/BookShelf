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

// docs/architecture/database.md section 4.2. Temporary data: rows are deleted on
// sign-out and by the cleanup job.
@Entity("sessions")
export class Session {
  @PrimaryGeneratedColumn("identity", { generatedIdentity: "ALWAYS" })
  id: number;

  @Index()
  @Column({ type: "integer" })
  accountId: number;

  @ManyToOne(() => Account, { onDelete: "RESTRICT" })
  @JoinColumn()
  account: Relation<Account>;

  // SHA-256 hex of the random token kept in the cookie (overview section 10)
  @Column({ type: "varchar", length: 64, unique: true })
  tokenHash: string;

  @CreateDateColumn({ type: "timestamptz" })
  createdAt: Date;

  @Column({ type: "timestamptz" })
  lastActivityAt: Date;

  // lastActivityAt plus the idle timeout of the role (NFR-05-04)
  @Index()
  @Column({ type: "timestamptz" })
  expiresAt: Date;
}
