
import {
  Entity,
  Column,
  ManyToOne,
  JoinColumn,
  Index,
  OneToMany,
  Relation,
  Check,
} from "typeorm";
import { TimestampEntity } from "../../../common/entities/time-stamp.entities.js";
import { Product } from "./product.entities.js";
import { Module } from "../../modules/entities/module.entities.js";
import { PlanModule } from "../../plans/entities/plan-module.entities.js";
import { ProductModuleStatus } from "../enums/product-status.enums.js";
import { enumCheck } from "../../../common/utils/enum-check.utils.js";

@Entity("product_modules")
@Index("IDX_PRODUCT_MODULES_PRODUCT_ID", ["product_id"])
@Index("IDX_PRODUCT_MODULES_MODULE_ID", ["module_id"])
@Index("IDX_PRODUCT_MODULES_SORT_ORDER", ["product_id", "sortOrder"])
@Index("UQ_PRODUCT_MODULES_PRODUCT_MODULE", ["product_id", "module_id"], { unique: true, })
@Check("CK_PRODUCT_MODULES_SORT_ORDER", `"sort_order" >= 0`)
@Check("CK_PRODUCT_MODULES_STATUS", `"status" IN (${enumCheck(ProductModuleStatus)})`)

export class ProductModule extends TimestampEntity {
  @Column({ type: "uuid" })
  product_id: string;

  @Column({ type: "uuid" })
  module_id: string;

  @ManyToOne(() => Product, (product) => product.productModules, {
    onDelete: "RESTRICT",
  })
  @JoinColumn({ name: "product_id", referencedColumnName: "id" })
  product: Relation<Product>;

  @ManyToOne(() => Module, (module) => module.productModules, {
    onDelete: "RESTRICT",
  })
  @JoinColumn({ name: "module_id", referencedColumnName: "id" })
  module: Relation<Module>;

  @Column({ name: "sort_order", type: "integer", default: 0 })
  sortOrder: number;

  @Column({
    type: "varchar",
    length: 20,
    default: ProductModuleStatus.ACTIVE,
  })
  status: string;

  @OneToMany(() => PlanModule, (item) => item.productModule)
  planModules: Relation<PlanModule[]>;
}
