
import {
  Check,
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  Relation,
} from "typeorm";

import { User } from "./user.entities.js";
import { UserDevice } from "./user-device.entities.js";
import { AuthMethod, SessionRevokeReason } from "../enums/user.enums.js";
import { TimestampEntity } from "../../../common/entities/time-stamp.entities.js";

@Entity("sessions")

@Index("IDX_SESSIONS_USER_ID", ["userId"])
@Index("IDX_SESSIONS_DEVICE_ID", ["deviceId"])
@Index("IDX_SESSIONS_ABSOLUTE_EXPIRES_AT", ["absoluteExpiresAt"])
@Index("IDX_SESSIONS_IDLE_EXPIRES_AT", ["idleExpiresAt"])
@Index("IDX_SESSIONS_ACTIVE_USER", ["userId"], { where: `"revoked_at" IS NULL`, })
@Check("CK_SESSIONS_AUTH_METHODS", `"auth_methods" IS NOT NULL AND CARDINALITY("auth_methods") BETWEEN 1 AND 10 AND "auth_methods" <@ ARRAY['pwd', 'otp', 'passkey', 'sso', 'recovery_code']::text[]`,)
@Check("CK_SESSIONS_EXPIRY", `"idle_expires_at" > "created_at" AND "absolute_expires_at" > "created_at" AND "idle_expires_at" <= "absolute_expires_at"`,)
@Check("CK_SESSIONS_REVOKE_REASON", `("revoked_at" IS NULL AND "revoke_reason" IS NULL) OR ("revoked_at" IS NOT NULL)`,)

export class UserSession extends TimestampEntity {
  @Column({ name: "user_id", type: "uuid" })
  userId: string;

  @ManyToOne(() => User, { onDelete: "CASCADE" })
  @JoinColumn({ name: "user_id", referencedColumnName: "id" })
  user: Relation<User>;

  @Column({ name: "device_id", type: "uuid", nullable: true })
  deviceId: string | null;

  @ManyToOne(() => UserDevice, {
    nullable: true,
    onDelete: "SET NULL",
  })
  @JoinColumn({ name: "device_id", referencedColumnName: "id" })
  device: Relation<UserDevice>;

  // @Column()
  // tenantId: string;

  // @Column()
  // productId: string;

  @Column({
    name: "auth_methods",
    type: "text",
    array: true,
  })
  authMethods: AuthMethod[];

  //   @ManyToOne(() => UserTenant, {
  //     nullable: true,
  //     onDelete: "SET NULL",
  //   })
  //   @JoinColumn({ name: "active_membership_id" })
  //   activeMembership: UserTenant | null;

  @Column({
    name: "idle_expires_at",
    type: "timestamptz",
  })
  idleExpiresAt: Date;

  @Column({
    name: "absolute_expires_at",
    type: "timestamptz",
  })
  absoluteExpiresAt: Date;

  @Column({
    name: "revoked_at",
    type: "timestamptz",
    nullable: true,
  })
  revokedAt: Date | null;

  @Column({
    name: "revoke_reason",
    type: "varchar",
    length: 50,
    nullable: true,
  })
  revokeReason: SessionRevokeReason | null;
}
