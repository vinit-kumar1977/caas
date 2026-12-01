
import {
  Check,
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  Relation,
} from "typeorm";

import { User } from "./user.entities.js";
import { TimestampEntity } from "../../../common/entities/time-stamp.entities.js";

@Entity("devices")
@Index("IDX_DEVICES_USER_ID", ["userId"])
@Index("IDX_DEVICES_USER_LAST_SEEN", ["userId", "lastSeenAt"])
@Index("IDX_DEVICES_FINGERPRINT_HASH", ["fingerprintHash"])
@Check(
  "CK_DEVICES_FINGERPRINT_HASH",
  `"fingerprint_hash" IS NULL OR "fingerprint_hash" ~ '^[a-f0-9]{64}$'`,
)
@Check(
  "CK_DEVICES_USER_AGENT_LENGTH",
  `"user_agent" IS NULL OR LENGTH("user_agent") <= 2048`,
)
@Check(
  "CK_DEVICES_LAST_SEEN",
  `"last_seen_at" >= "first_seen_at"`,
)
export class UserDevice extends TimestampEntity {

  @Column({ name: "user_id", type: "uuid" })
  userId: string;

  @ManyToOne(() => User, { onDelete: "CASCADE" })
  @JoinColumn({ name: "user_id" ,referencedColumnName: "id", foreignKeyConstraintName: "FK_DEVICES_USER",})
  user: Relation<User>;

  /* SHA-256 hash of a normalized fingerprint, never the raw fingerprint. */
  @Column({
    name: "fingerprint_hash",
    type: "varchar",
    length: 64,
  })
  fingerprintHash: string;

  @Column({
    name: "user_agent",
    type: "text",
  })
  userAgent: string;

  /* Used for the "remember this device" MFA feature. */
  @Column({
    name: "trusted_until",
    type: "timestamptz",
    nullable: true,
  })
  trustedUntil: Date | null;

  @CreateDateColumn({
    name: "first_seen_at",
    type: "timestamptz",
  })
  firstSeenAt: Date;

  @Column({
    name: "last_seen_at",
    type: "timestamptz",
    default: () => "CURRENT_TIMESTAMP",
  })
  lastSeenAt: Date;

  @Column({
    name: "last_ip",
    type: "inet",
    nullable: true,
    select: false,
  })
  ip: string | null;

  // Prefer coarse location only; avoid storing precise location unnecessarily.
  @Column({
    name: "last_geo",
    type: "varchar",
    length: 100,
    nullable: true,
  })
  lastGeo: string | null;
}
