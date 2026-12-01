import { Check, Column, Entity, Index, JoinColumn, ManyToOne, Relation, Unique } from "typeorm";
import { TimestampEntity } from "../../../common/entities/time-stamp.entities.js";
import { Product } from "../../products/entities/product.entities.js";
import { Tenant } from "./tenant.entities.js";
import { enumCheck } from "../../../common/utils/enum-check.utils.js";
import { TenantProductStatus } from "../enums/tenant.enums.js";

@Entity('tenant_products')

@Unique("UQ_TENANT_PRODUCTS_TENANT_PRODUCT", ["tenantId", "productId"])
@Index("IDX_TENANT_PRODUCTS_TENANT_STATUS", ["tenantId", "status"])
@Index("IDX_TENANT_PRODUCTS_PRODUCT_STATUS", ["productId", "status"])
@Check("CK_TENANT_PRODUCTS_STATUS", `"status" IN (${enumCheck(TenantProductStatus)})`)
@Check("CK_TENANT_PRODUCTS_SETTINGS_OBJECT", `JSONB_TYPEOF("settings") = 'object'`)
@Check("CK_TENANT_PRODUCTS_SETTINGS_SIZE", `OCTET_LENGTH("settings"::TEXT) <= 16384`)

export class TenantProduct extends TimestampEntity {
  @Column({ type: 'uuid', name: "tenant_id", })
  tenantId: string;

  @Column({ type: 'uuid',name: "product_id", })
  productId: string;

  @ManyToOne(() => Product, (product) => product.tenantProducts, {
    onDelete: "RESTRICT",
    onUpdate: "CASCADE",
  })
  @JoinColumn({ name: "product_id", referencedColumnName: "id" })
  product: Relation<Product>;

  @ManyToOne(() => Tenant, (tenant) => tenant.tenantProducts, {
    onDelete: "RESTRICT",
    onUpdate: "CASCADE",
  })
  @JoinColumn({ name: "tenant_id", referencedColumnName: "id" })
  tenant: Relation<Tenant>;

  @Column({ type: 'varchar', length: 30, default: TenantProductStatus.ACTIVE })
  status: string;

  @Column({ type: 'jsonb', default: {} })
  settings: Record<string, unknown>;

}