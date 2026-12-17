import { Column, Entity, Index } from "typeorm";
import { NotificationChannel, NotificationStatus } from "../enums/notification.enums.js";
import { TimestampEntity } from "../../../common/entities/time-stamp.entities.js";

@Entity({ name: "notification_jobs" })
@Index("IDX_notification_jobs_poll", ["status", "nextAttemptAt", "createdAt"])
@Index("UQ_notification_jobs_idempotency", ["tenantId", "productId", "idempotencyKey"], { unique: true })
export class NotificationJob extends TimestampEntity {
    @Column({ name: "tenant_id", type: "uuid" }) tenantId: string;
    @Column({ name: "product_id", type: "uuid" }) productId: string;
    @Column({ name: "user_id", type: "uuid", nullable: true }) userId: string | null;
    @Column({ type: "varchar", length: 30 }) channel: NotificationChannel;
    @Column({ type: "jsonb" }) payload: Record<string, unknown>;
    @Column({ type: "varchar", length: 20, default: NotificationStatus.PENDING }) status: NotificationStatus;
    @Column({ name: "idempotency_key", type: "varchar", length: 255, nullable: true }) idempotencyKey: string | null;
    @Column({ name: "attempts", type: "int", default: 0 }) attempts: number;
    @Column({ name: "max_attempts", type: "int", default: 4 }) maxAttempts: number;
    @Column({ name: "next_attempt_at", type: "timestamptz", nullable: true }) nextAttemptAt: Date | null;
    @Column({ name: "locked_at", type: "timestamptz", nullable: true }) lockedAt: Date | null;
    @Column({ name: "provider_message_id", type: "varchar", length: 255, nullable: true }) providerMessageId: string | null;
    @Column({ name: "last_error", type: "text", nullable: true }) lastError: string | null;
    @Column({ name: "sent_at", type: "timestamptz", nullable: true }) sentAt: Date | null;
}
