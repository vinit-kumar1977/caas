import {
    Entity,
    Column,
    Index,
    OneToMany,
    Relation,
    Check,
} from "typeorm";

import { AuditEntity } from "../../../common/entities/audit.entities.js";
import { ProductSettings } from "../validations/product.validations.js";
import { Plan } from "../../plans/entities/plan.entities.js";
import { ProductModule } from "./product-module.entities.js";
import { ProductStatus } from "../enums/product-status.enums.js";
import { enumCheck } from "../../../common/utils/enum-check.utils.js";
import { TenantProduct } from "../../tenants/entities/tenant-product.entities.js";

@Entity({ name: "products" })
@Index("UQ_PRODUCTS_CODE", ["code"], { unique: true })
@Index("UQ_PRODUCTS_SUB_DOMAIN", ["subDomain"], { unique: true })
@Index("IDX_PRODUCTS_STATUS", ["status"])
@Index("IDX_PRODUCTS_PUBLIC_STATUS", ["isPublic", "status"])
@Check("CK_PRODUCTS_NAME", `"name" = BTRIM("name") AND LENGTH("name") >= 2`)
@Check("CK_PRODUCTS_CODE", `"code" ~ '^[a-z][a-z0-9_]{1,49}$'`)
@Check("CK_PRODUCTS_SUB_DOMAIN", `"sub_domain" ~ '^[a-z0-9]([a-z0-9-]{0,98}[a-z0-9])?$'`)
@Check("CK_PRODUCTS_STATUS", `"status" IN (${enumCheck(ProductStatus)})`)
@Check("CK_PRODUCTS_SETTINGS", `JSONB_TYPEOF("settings") = 'object'`)

export class Product extends AuditEntity {

    @Column({
        type: "varchar",
        length: 100,
    })
    name: string;

    @Column({
        type: "varchar",
        length: 50,
    })
    code: string;

    @Column({
        name: "sub_domain",
        type: "varchar",
        length: 100,
    })
    subDomain: string;

    @Column({
        type: "text",
        nullable: true,
    })
    description: string | null;

    @Column({
        type: "varchar",
        length: 255,
        nullable: true,
    })
    logo: string | null;

    @Column({
        type: "varchar",
        length: 20,
        default: "active",
    })
    status: string;

    @Column({
        name: "is_public",
        type: "boolean",
        default: false,
    })
    isPublic: boolean;

    @Column({
        type: "jsonb",
        default: () => "'{}'::jsonb",
    })
    settings: ProductSettings;

    @OneToMany(() => ProductModule, (item) => item.module)
    productModules: Relation<ProductModule[]>;

    @OneToMany(() => TenantProduct, (item) => item.product)
    tenantProducts: Relation<TenantProduct[]>;

    @OneToMany(() => Plan, (item) => item.product)
    plans: Relation<Plan[]>;
}