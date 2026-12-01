
import {
    Entity,
    Column,
    Relation,
    ManyToOne,
    JoinColumn,
    Index,
    Check,
    Unique,
} from "typeorm";
import { AuditEntity } from "../../../common/entities/audit.entities.js";
import { Module } from "./module.entities.js";
import { FeatureCatalog } from "./feature-catalog.entities.js";
import { ModuleFeatureStatus } from "../enums/module.enums.js";
import { enumCheck } from "../../../common/utils/enum-check.utils.js";

@Entity("module_features")
@Unique("UQ_MODULE_FEATURE_MODULE_FEATURE", ["moduleId", "featureId"])
@Index("IDX_MODULE_FEATURE_MODULE_STATUS", ["moduleId", "status"])
@Index("IDX_MODULE_FEATURE_FEATURE", ["featureId"])
@Check("CK_MODULE_FEATURE_STATUS", `"status" IN (${enumCheck(ModuleFeatureStatus)})`,)

export class ModuleFeature extends AuditEntity {
    @Column({ type: "uuid", name: "module_id" })
    moduleId: string;

    @ManyToOne(() => Module, (module) => module.moduleFeatures, {
        onDelete: "RESTRICT",
        onUpdate: "CASCADE",
    })
    @JoinColumn({ name: "module_id", referencedColumnName: "id" })
    module: Relation<Module>;

    @Column({ type: "uuid", name: "feature_id" })
    featureId: string;

    @ManyToOne(() => FeatureCatalog, (feature) => feature.moduleFeatures, {
        onDelete: "RESTRICT",
        onUpdate: "CASCADE",
    })
    @JoinColumn({ name: "feature_id", referencedColumnName: "id" })
    feature: Relation<FeatureCatalog>;

    @Column({
        type: "varchar",
        default: ModuleFeatureStatus.ACTIVE,
    })
    status: string;
}
