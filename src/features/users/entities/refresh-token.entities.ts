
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
import { UserSession } from "./session.entities.js";

@Entity("refresh_tokens")

@Index("UQ_REFRESH_TOKENS_HASH", ["tokenHash"], { unique: true })
@Index("IDX_REFRESH_TOKENS_SESSION", ["sessionId"])
@Index("IDX_REFRESH_TOKENS_FAMILY", ["familyId"])
@Index("IDX_REFRESH_TOKENS_PARENT", ["parentId"])

@Index("IDX_REFRESH_TOKENS_ACTIVE_SESSION",["sessionId", "expiresAt"],{where: `"used_at" IS NULL AND "revoked_at" IS NULL`})
@Index("IDX_REFRESH_TOKENS_ACTIVE_FAMILY",["familyId"],{where: `"used_at" IS NULL AND "revoked_at" IS NULL`})
@Check("CK_REFRESH_TOKENS_PARENT",`"parent_id" IS NULL OR "parent_id" <> "id"`,)


export class RefreshToken extends TimestampEntity {

    @Column({
        name: "session_id",
        type: "uuid",
    })
    sessionId: string;

    @ManyToOne(
        () => UserSession,
        {
            nullable: false,
            onDelete: "CASCADE",
        },
    )
    @JoinColumn({
        name: "session_id",
        referencedColumnName: "id",
        foreignKeyConstraintName: "FK_REFRESH_TOKENS_SESSION",
    })
    session: Relation<UserSession>;

    @Column({
        name: "family_id",
        type: "uuid",
    })
    familyId: string;

    @Column({
        name: "token_hash",
        type: "varchar",
        length: 64,
        unique: true,
        select: false,
    })
    tokenHash: string;

    @Column({
        name: "parent_id",
        type: "uuid",
        nullable: true,
    })
    parentId: string | null;

    @ManyToOne(
        () => RefreshToken,
        {
            nullable: true,
            onDelete: "RESTRICT",
        },
    )
    @JoinColumn({
        name: "parent_id",
        referencedColumnName: "id",
        foreignKeyConstraintName: "FK_REFRESH_TOKENS_PARENT",
    })
    parent: RefreshToken | null;

    @Column({
        name: "expires_at",
        type: "timestamptz",
    })
    expiresAt: Date;

    @Column({
        name: "used_at",
        type: "timestamptz",
        nullable: true,
    })
    usedAt: Date | null;

    @Column({
        name: "revoked_at",
        type: "timestamptz",
        nullable: true,
    })
    revokedAt: Date | null;
}
