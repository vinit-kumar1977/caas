
import {
    Entity,
    Column,
    Index,
    Check,
    OneToMany,
    Relation,
} from "typeorm";
import { AuditEntity } from "../../../common/entities/audit.entities.js";
import { ModuleFeature } from "./module-feature.entities.js";
import { enumCheck } from "../../../common/utils/enum-check.utils.js";
import { ModuleFeatureStatus } from "../enums/module.enums.js";

@Entity("feature_catalogs")
@Index("IDX_FEATURE_CATALOGS_STATUS", ["status"])
@Index("IDX_FEATURE_CATALOGS_SYSTEM_STATUS", ["isSystem", "status"])
@Check("CK_FEATURE_CATALOGS_NAME",`"name" = BTRIM("name") AND LENGTH("name") BETWEEN 2 AND 150`,)
@Check("CK_FEATURE_CATALOGS_DESCRIPTION",`"description" IS NULL OR LENGTH("description") <= 2000`,)
@Check("CK_FEATURE_CATALOGS_FEATURES_OBJECT",`JSONB_TYPEOF("features") = 'object'`,)
@Check("CK_FEATURE_CATALOGS_FEATURES_SIZE",`OCTET_LENGTH("features"::TEXT) <= 65536`,)
@Check("CK_FEATURE_CATALOGS_STATUS",`"status" IN (${enumCheck(ModuleFeatureStatus)})`,)

export class FeatureCatalog extends AuditEntity
 {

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
        name: "feature_type",
        type: "varchar",
    })
    featureType: string;

    @Column({
        type: "jsonb",
        default: () => "'{}'::jsonb",
    })
    features: Record<string, unknown>;

    @Column({
        name: "is_system",
        type: "boolean",
        default: true,
    })
    isSystem: boolean;

    @Column({
        type: "varchar",
        default: "active",
    })
    status: string;

    @OneToMany(() => ModuleFeature, (item) => item.feature)
    moduleFeatures: Relation<ModuleFeature[]>;
}
