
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
import { TimestampEntity } from "../../../common/entities/time-stamp.entities.js";

@Entity("mfa_recovery_codes")

@Index(
    "IDX_MFA_RECOVERY_CODES_USER_ID",
    ["userId"],
)

@Index(
    "UQ_MFA_RECOVERY_CODES_CODE_HASH",
    ["codeHash"],
    { unique: true },
)

@Index(
    "IDX_MFA_RECOVERY_CODES_UNUSED",
    ["userId"],
    {
        where: `"used_at" IS NULL`,
    },
)

@Check(
    "CK_MFA_RECOVERY_CODES_HASH",
    `OCTET_LENGTH("code_hash") = 32`,
)

@Check(
    "CK_MFA_RECOVERY_CODES_USED_AT",
    `"used_at" IS NULL OR "used_at" >= "created_at"`,
)

@Entity("mfa_recovery_codes")
export class MfaRecoveryCode extends TimestampEntity {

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
        name: "code_hash",
        type: "bytea",
        select: false,
    })
    codeHash: Buffer;

    @Column({
        name: "used_at",
        type: "timestamptz",
        nullable: true,
    })
    usedAt: Date | null;
}
