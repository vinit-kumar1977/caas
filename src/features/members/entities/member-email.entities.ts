import {
    Check,
    Column,
    Entity,
    Index,
} from "typeorm";

import { TimestampEntity } from "../../../common/entities/time-stamp.entities.js";

@Entity("member_emails")

@Index("UQ_MEMBER_EMAILS_EMAIL",["email"],{ unique: true })
@Index("IDX_MEMBER_EMAILS_MEMBER_ID",["memberId"])
@Index("UQ_MEMBER_EMAILS_PRIMARY",["memberId"],{unique: true,where: `"is_primary" = true`,})
@Check(
    "CK_MEMBER_EMAILS_EMAIL",
    `
        CHAR_LENGTH("email"::text) BETWEEN 5 AND 254
        AND "email"::text = BTRIM("email"::text)
        AND "email"::text !~ '[[:space:]]'
        AND "email"::text ~ '^[^@]+@[^@]+\\.[^@]+$'
    `
)

@Check(
    "CK_MEMBER_EMAILS_PRIMARY_VERIFIED",
    `
        "is_primary" = false
        OR "verified_at" IS NOT NULL
    `
)

export class MemberEmail extends TimestampEntity {

    @Column({
        name: "member_id",
        type: "uuid",
        nullable: false,
    })
    memberId: string;

    @Column({
        name: "email",
        type: "citext",
        nullable: false,
    })
    email: string;

    @Column({
        name: "verified_at",
        type: "timestamptz",
        nullable: true,
    })
    verifiedAt: Date | null;

    @Column({
        name: "is_primary",
        type: "boolean",
        default: false,
        nullable: false,
    })
    isPrimary: boolean;
}