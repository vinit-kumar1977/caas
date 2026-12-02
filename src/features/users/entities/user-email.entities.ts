
import {
    Check,
    Column,
    Entity,
    Index,
    JoinColumn,
    ManyToOne,
    Relation,
} from "typeorm";

import { TimestampEntity } from "../../../common/entities/time-stamp.entities.js";
import { User } from "./user.entities.js";

@Entity("user_emails")

@Index("UQ_USER_EMAILS_EMAIL", ["email"], {unique: true})
@Index("IDX_USER_EMAILS_USER_ID", ["userId"])
@Index("UQ_USER_EMAILS_PRIMARY", ["userId"], {unique: true, where: `"is_primary" = true`,})
@Check(
    "CK_USER_EMAILS_EMAIL",
    ` CHAR_LENGTH("email"::text) BETWEEN 5 AND 254
    AND "email"::text = BTRIM("email"::text)
    AND "email"::text !~ '[[:space:]]'
    AND "email"::text ~ '^[^@]+@[^@]+\\.[^@]+$'
    `)
@Check(
    "CK_USER_EMAILS_PRIMARY_VERIFIED",
    ` "is_primary" = false
    OR "verified_at" IS NOT NULL
    `)

export class UserEmail extends TimestampEntity {

    @Column({
        name: "user_id",
        type: "uuid",
    })
    userId: string;

    @ManyToOne(() => User, (user) => user.emails, {
        nullable: false,
        onDelete: "CASCADE",
    })
    @JoinColumn({
        name: "user_id",
        referencedColumnName: "id",
    })
    user: Relation<User>;

    @Column({
        name: "email",
        type: "citext",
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
    })
    isPrimary: boolean;
}
