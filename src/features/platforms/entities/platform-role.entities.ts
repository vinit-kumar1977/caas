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
import { PlatformRoleStatus } from "../enums/platform.enums.js";
import { PlatformRolePermission } from "./platform-role-permission.entities.js";

@Entity("platform_roles")
@Index("UQ_PLATFORM_ROLES_CODE", ["code"], { unique: true })
@Index("IDX_PLATFORM_ROLES_STATUS", ["status"])
@Check("CK_PLATFORM_ROLES_CODE", `"code" ~ '^[a-z][a-z0-9_]{2,99}$'`)
@Check("CK_PLATFORM_ROLES_NAME", `"name" = BTRIM("name") AND LENGTH("name") BETWEEN 2 AND 150`)
@Check("CK_PLATFORM_ROLES_STATUS", `"status" IN (${enumCheck(PlatformRoleStatus)})`)
export class PlatformRole extends AuditEntity {
  @Column({ type: "varchar", length: 100 })
  code: string;

  @Column({ type: "varchar", length: 150 })
  name: string;

  @Column({ type: "text", nullable: true })
  description: string | null;

  @Column({
    type: "varchar",
    length: 20,
    default: PlatformRoleStatus.ACTIVE,
  })
  status: PlatformRoleStatus;

  @Column({ name: "is_system", type: "boolean", default: false })
  isSystem: boolean;

  @OneToMany(
    () => PlatformRolePermission,
    (rolePermission) => rolePermission.role,
  )
  rolePermissions: Relation<PlatformRolePermission[]>;
}