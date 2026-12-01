
import { Check, Column, Entity, Index, OneToMany, Relation } from "typeorm";
import { AuditEntity } from "../../../common/entities/audit.entities.js";
import { enumCheck } from "../../../common/utils/enum-check.utils.js";
import { TenantStatus } from "../enums/tenant.enums.js";
import { TenantProduct } from "./tenant-product.entities.js";

@Entity("tenants")

@Index("UQ_TENANTS_CODE", ["code"], { unique: true })
@Index("UQ_TENANTS_SUB_DOMAIN", ["subDomain"], { unique: true })
@Index("IDX_TENANTS_STATUS", ["status"])
@Check("CK_TENANTS_CODE", `"code" ~ '^[A-Z][A-Z0-9_]{1,49}$'`)
@Check("CK_TENANTS_NAME", `"name" = BTRIM("name") AND LENGTH("name") >= 2`)
@Check("CK_TENANTS_SUB_DOMAIN", `"sub_domain" ~ '^[a-z0-9]([a-z0-9-]{0,98}[a-z0-9])?$'`)
@Check("CK_TENANTS_STATUS", `"status" IN (${enumCheck(TenantStatus)})`)
@Check("CK_TENANTS_SETTINGS", `JSONB_TYPEOF("settings") = 'object'`)

export class Tenant extends AuditEntity {

  @Column({
    name: "code",
    type: "varchar",
    length: 50,
  })
  code: string;

  @Column({
    type: "varchar",
    length: 150,
  })
  name: string;

  @Column({
    name: "sub_domain",
    type: "varchar",
    length: 100,
  })
  subDomain: string;

  @Column({
    type: "varchar",
    length: 30,
    default: "active",
  })
  status: string;

  @Column({
    type: "jsonb",
    default: () => "'{}'::jsonb",
  })
  settings: Record<string, unknown>;

  @OneToMany(() => TenantProduct, (item) => item.tenant)
  tenantProducts: Relation<TenantProduct[]>;
}
