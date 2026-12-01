import { Column, Entity, Index, JoinColumn, ManyToOne, Relation, Unique } from "typeorm";
import { TimestampEntity } from "../../../common/entities/time-stamp.entities.js";
import { Product } from "../../products/entities/product.entities.js";
import { Tenant } from "./tenant.entities.js";

@Entity('tenant_products')
@Unique(['tenant_id', 'product_id'])
@Index(['tenant_id', 'status'])
@Index(['product_id', 'status'])
export class TenantProduct extends TimestampEntity {
  @Column({ type: 'uuid' })
  tenant_id: string;

  @Column({ type: 'uuid' })
  product_id: string;

  @ManyToOne(() => Product, (product) => product.tenantProducts, {
      onDelete: "RESTRICT",
    })
    @JoinColumn({ name: "product_id", referencedColumnName: "id" })
    product: Relation<Product>;
  
    @ManyToOne(() => Tenant, (tenant) => tenant.tenantProducts, {
      onDelete: "RESTRICT",
    })
    @JoinColumn({ name: "tenant_id", referencedColumnName: "id" })
    tenant: Relation<Tenant>;

  @Column({ type: 'varchar', length: 30, default: 'ACTIVE' })
  status: string;

  @Column({ type: 'jsonb', default: {} })
  settings: Record<string, unknown>;

  @Column({
    type: "timestamptz",
    name: "activated_at",
    nullable:true
  })
  activatedAt:Date | null
}