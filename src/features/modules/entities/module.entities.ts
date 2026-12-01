import {
    Entity,
    Column,
    OneToMany,
    Relation,
    Check,
    Index,
} from "typeorm";

import { AuditEntity } from "../../../common/entities/audit.entities.js";
import { ProductModule } from "../../products/entities/product-module.entities.js";
import { ModuleFeature } from "./module-feature.entities.js";
import { ModuleStatus } from "../enums/module.enums.js";
import { enumCheck } from "../../../common/utils/enum-check.utils.js";

@Entity("modules")

@Index("UQ_MODULE_CODE", ["code"], { unique: true })
@Index("UQ_MODULE_ROUTE_KEY", ["routeKey"], { unique: true })
@Index("IDX_MODULE_STATUS_SORT_ORDER", ["status", "sortOrder"])
@Check("CK_MODULE_NAME", `"name" = BTRIM("name") AND LENGTH("name") BETWEEN 2 AND 150`)
@Check("CK_MODULE_CODE", `"code" = LOWER(BTRIM("code")) AND "code" ~ '^[a-z][a-z0-9_]{2,99}$'`,)
@Check("CK_MODULE_ROUTE_KEY", `"route_key" ~ '^[a-z/_-]{2,150}$'`)
@Check("CK_MODULE_SORT_ORDER", `"sort_order" BETWEEN 0 AND 1000000`,)
@Check("CK_MODULE_SETTINGS_OBJECT", `JSONB_TYPEOF("settings") = 'object'`)
@Check("CK_MODULE_ICON", `"icon" IS NULL OR "icon" ~ '^[a-zA-Z0-9_-]{1,80}$'`)
@Check("CK_MODULE_DESCRIPTION_LENGTH", `"description" IS NULL OR LENGTH("description") <= 2000`)
@Check("CK_MODULE_SETTINGS_SIZE", `OCTET_LENGTH("settings"::TEXT) <= 65536`)
@Check("CK_MODULE_STATUS", `"status" IN (${enumCheck(ModuleStatus)})`)

export class Module extends AuditEntity {
    @Column({
        type: "varchar",
        length: 100,
    })
    code: string;

    @Column({
        type: "varchar",
        length: 150,
    })
    name: string;

    @Column({
        type: "text",
        nullable: true,
    })
    description: string | null;

    @Column({
        type: "varchar",
        name: "route_key",
        length: 150,
    })
    routeKey: string;

    @Column({
        type: "varchar",
        length: 80,
        nullable: true,
    })
    icon: string | null;

    @Column({
        type: "varchar",
        length: 20,
        default: ModuleStatus.ACTIVE,
    })
    status: string;

    @Column({
        name: "sort_order",
        type: "integer",
        default: 0,
    })
    sortOrder: number;

    @Column({
        type: "jsonb",
        default: () => "'{}'::jsonb",
    })
    settings: Record<string, unknown>;

    @OneToMany(
        () => ProductModule,
        (item) => item.module
    )
    productModules: Relation<ProductModule[]>;

    @OneToMany(
        () => ModuleFeature,
        (item) => item.module
    )
    moduleFeatures: Relation<ModuleFeature[]>;
}