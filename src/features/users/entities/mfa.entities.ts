
import {
    Check,
    Column,
    Entity,
    Index,
    JoinColumn,
    ManyToOne,
    Relation,
} from "typeorm";

import { User } from "./user.entities.js";
import { MfaFactorStatus, MfaFactorType } from "../enums/user.enums.js";
import { enumCheck } from "../../../common/utils/enum-check.utils.js";
import { TimestampEntity } from "../../../common/entities/time-stamp.entities.js";

@Entity("mfa_factors")

@Index("IDX_MFA_FACTORS_USER_ID", ["userId"])

@Index(
    "IDX_MFA_FACTORS_USER_STATUS",
    ["userId", "status"],
)

@Check(
    "CK_MFA_FACTORS_TYPE",
    `"type" IN (${enumCheck(MfaFactorType)})`,
)

@Check(
    "CK_MFA_FACTORS_STATUS",
    `"status" IN (${enumCheck(MfaFactorStatus)})`,
)

@Check(
    "CK_MFA_FACTORS_SECRET",
    `
    (
        "type" = 'totp'
        AND "secret_encrypted" IS NOT NULL
    )
    OR
    (
        "type" IN ('sms', 'email_otp')
        AND "secret_encrypted" IS NULL
    )
    `,
)

export class MfaFactor extends TimestampEntity {

    @Column({
        name: "user_id",
        type: "uuid",
    })
    userId: string;

    @ManyToOne(() => User, {
        nullable: false,
        onDelete: "CASCADE",
    })
    @JoinColumn({
        name: "user_id",
        referencedColumnName: "id",
    })
    user: Relation<User>;

    @Column({
        name: "type",
        type: "varchar",
        length: 20,
    })
    type: MfaFactorType;

    @Column({
        name: "secret_encrypted",
        type: "bytea",
        nullable: true,
        select: false,
    })
    secretEncrypted: Buffer | null;

    @Column({
        name: "status",
        type: "varchar",
        length: 20,
        default: MfaFactorStatus.PENDING,
    })
    status: MfaFactorStatus;
}
