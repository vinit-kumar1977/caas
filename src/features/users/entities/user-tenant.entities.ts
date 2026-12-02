
import {
  Entity,
  Column,
  ManyToOne,
  JoinColumn,
  Index,
  Relation,
  Check,
  Unique,
} from "typeorm";
import { TimestampEntity } from "../../../common/entities/time-stamp.entities.js";
import { enumCheck } from "../../../common/utils/enum-check.utils.js";
import { User } from "./user.entities.js";
import { Tenant } from "../../tenants/entities/tenant.entities.js";
import { UserTenantStatus } from "../enums/user.enums.js";

@Entity("user_tenants")

@Unique("UQ_USER_TENANTS_USER_TENANT",["userId", "tenantId"])
@Index("IDX_USER_TENANTS_USER_ID", ["userId"])
@Index("IDX_USER_TENANTS_TENANT_ID", ["tenantId"])
@Index("IDX_USER_TENANTS_TENANT_STATUS",["tenantId", "status"])
@Index("IDX_USER_TENANTS_TENANT_STATUS", ["tenantId", "status"])
@Check("CK_USER_TENANTS_STATUS", `"status" IN (${enumCheck(UserTenantStatus)})`)

export class UserTenant extends TimestampEntity {
  @Column({ type: "uuid" })
  userId: string;

  @Column({ type: "uuid" })
  tenantId: string;

  @ManyToOne(() => User, (user) => user.userTenants, {
    onDelete: "RESTRICT",
  })
  @JoinColumn({ name: "user_id", referencedColumnName: "id" })
  user: Relation<User>;

  @ManyToOne(() => Tenant, (tenant) => tenant.userTenants, {
    onDelete: "RESTRICT",
  })
  @JoinColumn({ name: "tenant_id", referencedColumnName: "id" })
  tenant: Relation<Tenant>;

  @Column({
    type: "varchar",
    length: 20,
    default: UserTenantStatus.ACTIVE,
  })
  status: string;
}
