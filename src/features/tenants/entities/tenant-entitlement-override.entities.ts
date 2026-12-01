import {
    Check,
    Column,
    Entity,
    Index,
    JoinColumn,
    ManyToOne,
    Relation,
    Unique,
} from "typeorm";

import { TimestampEntity } from "../../../common/entities/time-stamp.entities.js";
import { enumCheck } from "../../../common/utils/enum-check.utils.js";
import { TenantProduct } from "../../tenants/entities/tenant-product.entities.js";
import { ModuleFeature } from "../../modules/entities/module-feature.entities.js";
import { TenantEntitlementOverrideStatus, TenantEntitlementOverrideType } from "../enums/tenant.enums.js";

@Entity("tenant_entitlement_overrides")

@Unique("UQ_TENANT_ENTITLEMENT_OVERRIDE_FEATURE", ["tenantProductId", "moduleFeatureId"])
@Index("IDX_TENANT_ENTITLEMENT_OVERRIDE_TENANT_STATUS", ["tenantProductId", "status"])
@Index("IDX_TENANT_ENTITLEMENT_OVERRIDE_FEATURE", ["moduleFeatureId"])
@Index("IDX_TENANT_ENTITLEMENT_OVERRIDE_EXPIRY", ["effectiveUntil"])
@Check("CK_TENANT_ENTITLEMENT_OVERRIDE_TYPE", `"override_type" IN (${enumCheck(TenantEntitlementOverrideType)})`)
@Check("CK_TENANT_ENTITLEMENT_OVERRIDE_STATUS", `"status" IN (${enumCheck(TenantEntitlementOverrideStatus)})`)
@Check("CK_TENANT_ENTITLEMENT_OVERRIDE_VALUE", `JSONB_TYPEOF("value") = 'object'`,)
@Check("CK_TENANT_ENTITLEMENT_OVERRIDE_VALUE_SIZE", `OCTET_LENGTH("value"::TEXT) <= 16384`,)
@Check("CK_TENANT_ENTITLEMENT_OVERRIDE_REASON", `"reason" = BTRIM("reason") AND LENGTH("reason") BETWEEN 5 AND 1000`,)
@Check("CK_TENANT_ENTITLEMENT_OVERRIDE_DATE", `"effective_until" IS NULL OR "effective_until" > "effective_from"`)

export class TenantEntitlementOverride extends TimestampEntity {

    @Column({
        name: "tenant_product_id",
        type: "uuid",
    })
    tenantProductId: string;

    @Column({
        name: "module_feature_id",
        type: "uuid",
    })
    moduleFeatureId: string;

    @ManyToOne(
        () => TenantProduct,
        {
            nullable: false,
            onDelete: "RESTRICT",
            onUpdate: "CASCADE",
        },
    )
    @JoinColumn({
        name: "tenant_product_id",
        referencedColumnName: "id",
    })
    tenantProduct: Relation<TenantProduct>;

    @ManyToOne(
        () => ModuleFeature,
        {
            nullable: false,
            onDelete: "RESTRICT",
            onUpdate: "CASCADE",
        },
    )
    @JoinColumn({
        name: "module_feature_id",
        referencedColumnName: "id",
    })
    moduleFeature: Relation<ModuleFeature>;

    @Column({
        name: "override_type",
        type: "varchar",
        length: 20,
    })
    overrideType: TenantEntitlementOverrideType;

    @Column({
        type: "jsonb",
        default: () => "'{}'::jsonb",
    })
    value: Record<string, unknown>;

    @Column({
        type: "varchar",
        length: 1000,
    })
    reason: string;

    @Column({
        name: "effective_from",
        type: "timestamptz",
        default: () => "CURRENT_TIMESTAMP",
    })
    effectiveFrom: Date;

    @Column({
        name: "effective_until",
        type: "timestamptz",
        nullable: true,
    })
    effectiveUntil: Date | null;

    @Column({
        name: "revoked_by",
        type: "uuid",
        nullable: true,
    })
    revokedBy: string | null;

    @Column({
        type: "varchar",
        length: 20,
        default: TenantEntitlementOverrideStatus.ACTIVE,
    })
    status: TenantEntitlementOverrideStatus;
}