
import {
    Check,
    Column,
    Entity,
    Index,
} from "typeorm";

import { AuditEntity } from "../../../common/entities/audit.entities.js";
import { enumCheck } from "../../../common/utils/enum-check.utils.js";
import { MemberStatus } from "../enums/member.enums.js";

@Entity("members")

@Index("UQ_MEMBERS_EMAIL", ["email"], { unique: true, })
@Index("IDX_MEMBERS_STATUS", ["status"])
@Index("IDX_MEMBERS_LAST_LOGIN", ["lastLoginAt"])
@Check(
    "CK_MEMBERS_EMAIL",
    `CHAR_LENGTH("email"::text) BETWEEN 5 AND 254
    AND "email"::text = BTRIM("email"::text)
    AND "email"::text !~ '[[:space:]]'
    AND "email"::text ~ '^[^@]+@[^@]+\\.[^@]+$'
`)

@Check(
    "CK_MEMBERS_NAME",
    `
    "name" = BTRIM("name")
    AND CHAR_LENGTH("name") BETWEEN 2 AND 100
    AND "name" !~ '[[:cntrl:]]'
`)

@Check(
    "CK_MEMBERS_PROFILE",
    `
    "profile" IS NULL
    OR (
        CHAR_LENGTH("profile") BETWEEN 1 AND 2048
        AND "profile" = BTRIM("profile")
)`)

@Check("CK_MEMBERS_STATUS", `"status" IN (${enumCheck(MemberStatus)})`,)

export class Member extends AuditEntity {

    @Column({
        name: "email",
        type: "citext",
    })
    email: string;

    @Column({
        type: "varchar",
        length: 100,
    })
    name: string;

    @Column({
        name: "phone_number",
        type: "varchar",
        length: 16,
        nullable: true,
    })
    phoneNumber: string | null;

    @Column({
        name: "profile",
        type: "varchar",
        length: 2048,
        nullable: true,
    })
    profile: string | null;

    @Column({
        type: "varchar",
        length: 20,
        default: MemberStatus.PENDING,
    })
    status: MemberStatus;

    @Column({
        name: "last_login_at",
        type: "timestamptz",
        nullable: true,
    })
    lastLoginAt: Date | null;
}
