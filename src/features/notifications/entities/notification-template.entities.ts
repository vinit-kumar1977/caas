import { Column, Entity, Index } from "typeorm";
import { TimestampEntity } from "../../../common/entities/time-stamp.entities.js";
import { NotificationChannel } from "../enums/notification.enums.js";

@Entity({ name: "notification_templates" })
@Index(
  "UQ_notification_templates_scope",
  ["tenantId", "productId", "channel", "templateId"],
  { unique: true },
)
export class NotificationTemplate extends TimestampEntity {
  @Column({ name: "tenant_id", type: "uuid" })
  tenantId: string;

  @Column({ name: "product_id", type: "uuid" })
  productId: string;

  @Column({ type: "varchar", length: 30 })
  channel: NotificationChannel;

  @Column({ name: "template_id", type: "varchar", length: 100 })
  templateId: string;

  @Column({ type: "text" })
  content: string;
}
