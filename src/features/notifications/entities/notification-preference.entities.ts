import { Column, Entity, Index } from "typeorm";
import { NotificationChannel } from "../enums/notification.enums.js";
import { TimestampEntity } from "../../../common/entities/time-stamp.entities.js";

@Entity({ name: "notification_preferences" })
@Index("UQ_notification_preferences_scope", ["tenantId", "productId", "userId", "channel"], { unique: true })
export class NotificationPreference extends TimestampEntity {
    @Column({ name: "tenant_id", type: "uuid" }) tenantId: string;
    @Column({ name: "product_id", type: "uuid" }) productId: string;
    @Column({ name: "user_id", type: "uuid" }) userId: string;
    @Column({ type: "varchar", length: 30 }) channel: NotificationChannel;
    @Column({ type: "boolean", default: true }) enabled: boolean;
}
