import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  Relation,
  Unique,
} from "typeorm";
import { AuditEntity } from "../../../common/entities/audit.entities.js";
import { PlatformPermission } from "./platform-permission.entities.js";
import { PlatformRole } from "./platform-role.entities.js";

@Entity("platform_role_permissions")
@Unique("UQ_PLATFORM_ROLE_PERMISSIONS_ROLE_PERMISSION", ["roleId", "permissionId"])
@Index("IDX_PLATFORM_ROLE_PERMISSIONS_ROLE", ["roleId"])
@Index("IDX_PLATFORM_ROLE_PERMISSIONS_PERMISSION", ["permissionId"])
export class PlatformRolePermission extends AuditEntity {
  @Column({ name: "role_id", type: "uuid" })
  roleId: string;

  @ManyToOne(() => PlatformRole, (role) => role.rolePermissions, {
    onDelete: "CASCADE",
    onUpdate: "CASCADE",
  })
  @JoinColumn({ name: "role_id", referencedColumnName: "id" })
  role: Relation<PlatformRole>;

  @Column({ name: "permission_id", type: "uuid" })
  permissionId: string;

  @ManyToOne(
    () => PlatformPermission,
    (permission) => permission.rolePermissions,
    {
      onDelete: "RESTRICT",
      onUpdate: "CASCADE",
    },
  )
  @JoinColumn({ name: "permission_id", referencedColumnName: "id" })
  permission: Relation<PlatformPermission>;
}
