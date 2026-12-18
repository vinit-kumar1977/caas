import {
  Check,
  Column,
  Entity,
  Index,
  OneToMany,
  Relation,
} from "typeorm";
import { AuditEntity } from "../../../common/entities/audit.entities.js";
import { enumCheck } from "../../../common/utils/enum-check.utils.js";
import { PlatformPermissionStatus } from "../enums/platform.enums.js";
import { PlatformRolePermission } from "./platform-role-permission.entities.js";

@Entity("platform_permissions")
@Index("UQ_PLATFORM_PERMISSIONS_CODE", ["code"], { unique: true })
@Index("IDX_PLATFORM_PERMISSIONS_RESOURCE_ACTION", ["resource", "action"])
@Index("IDX_PLATFORM_PERMISSIONS_STATUS", ["status"])
@Check(
  "CK_PLATFORM_PERMISSIONS_CODE",
  `"code" ~ '^[a-z][a-z0-9_-]{1,99}\\.[a-z][a-z0-9_-]{1,99}$'`,
)
@Check(
  "CK_PLATFORM_PERMISSIONS_NAME",
  `"name" = BTRIM("name") AND LENGTH("name") BETWEEN 2 AND 150`,
)
@Check(
  "CK_PLATFORM_PERMISSIONS_RESOURCE",
  `"resource" ~ '^[a-z][a-z0-9_-]{1,99}$'`,
)
@Check(
  "CK_PLATFORM_PERMISSIONS_ACTION",
  `"action" ~ '^[a-z][a-z0-9_-]{1,99}$'`,
)
@Check(
  "CK_PLATFORM_PERMISSIONS_STATUS",
  `"status" IN (${enumCheck(PlatformPermissionStatus)})`,
)
export class PlatformPermission extends AuditEntity {
  @Column({ type: "varchar", length: 200 })
  code: string;

  @Column({ type: "varchar", length: 150 })
  name: string;

  @Column({ type: "varchar", length: 100 })
  resource: string;

  @Column({ type: "varchar", length: 100 })
  action: string;

  @Column({ type: "text", nullable: true })
  description: string | null;

  @Column({
    type: "varchar",
    length: 20,
    default: PlatformPermissionStatus.ACTIVE,
  })
  status: PlatformPermissionStatus;

  @Column({ name: "is_system", type: "boolean", default: false })
  isSystem: boolean;

  @OneToMany(
    () => PlatformRolePermission,
    (rolePermission) => rolePermission.permission,
  )
  rolePermissions: Relation<PlatformRolePermission[]>;
}