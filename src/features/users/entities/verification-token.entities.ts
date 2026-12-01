
import {
    Check,
    Column,
    Entity,
    Index,
    JoinColumn,
    ManyToOne,
    Relation,
} from "typeorm";

import { enumCheck } from "../../../common/utils/enum-check.utils.js";
import { VerificationTokenPurpose } from "../enums/user.enums.js";
import { User } from "./user.entities.js";
import { TimestampEntity } from "../../../common/entities/time-stamp.entities.js";

@Entity("verification_tokens")

@Index("UQ_VERIFICATION_TOKENS_HASH", ["tokenHash"], { unique: true, })
@Index("IDX_VERIFICATION_TOKENS_USER_PURPOSE", ["userId", "purpose"],)
@Index("IDX_VERIFICATION_TOKENS_EMAIL_PURPOSE", ["email", "purpose"],)
@Index("IDX_VERIFICATION_TOKENS_EXPIRES_AT", ["expiresAt"])
@Check("CK_VERIFICATION_TOKENS_PURPOSE", `"purpose" IN (${enumCheck(VerificationTokenPurpose)})`,)
@Check("CK_VERIFICATION_TOKENS_HASH", `LENGTH("token_hash") = 64`,)
@Check("CK_VERIFICATION_TOKENS_EXPIRY", `"expires_at" > "created_at"`,)
@Check("CK_VERIFICATION_TOKENS_EMAIL", `LENGTH("email") BETWEEN 5 AND 254`,)

export class VerificationToken extends TimestampEntity {

    @Column({
        name: "user_id",
        type: "uuid",
    })
    userId: string;
    @ManyToOne(() => User, { onDelete: "CASCADE" })

    @JoinColumn({
        name: "user_id",
        referencedColumnName: "id",
        foreignKeyConstraintName: "FK_VERIFICATION_TOKENS_USER",
    })
    user: Relation<User>;

    @Column({
        type: "citext",
    })
    email: string;

    @Column({
        type: "varchar",
        length: 30,
    })
    purpose: VerificationTokenPurpose;

    @Column({
        name: "token_hash",
        type: "varchar",
        length: 64,
        unique: true,
        select: false,
    })
    tokenHash: string;

    @Column({
        name: "expires_at",
        type: "timestamptz",
    })
    expiresAt: Date;

    @Column({
        type: "inet",
        nullable: true,
        select: false,
    })
    ip: string;
}
