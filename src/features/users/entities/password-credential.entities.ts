
import {
    Check,
    Column,
    Entity,
    JoinColumn,
    OneToOne,
    PrimaryColumn,
    Relation,
} from "typeorm";

import { User } from "./user.entities.js";
import { PrimaryKey } from "../../../common/entities/primary-key.entities.js";

@Entity("password_credentials")

@Check(
    "CK_PASSWORD_CREDENTIALS_HASH",
    `
    CHAR_LENGTH("password_hash") BETWEEN 20 AND 1024
    `
)

@Check(
    "CK_PASSWORD_CREDENTIALS_HASH_PARAMS",
    `
    jsonb_typeof("hash_params") = 'object'
    `
)

@Check(
    "CK_PASSWORD_CREDENTIALS_BREACHED_CHECK",
    `
    "breached_check_at" IS NULL
    OR "breached_check_at" <= CURRENT_TIMESTAMP
    `
)

export class PasswordCredential extends PrimaryKey {

    @PrimaryColumn({
        name: "user_id",
        type: "uuid",
    })
    userId: string;

    @OneToOne(() => User, (user) => user.passwordCredential, {
        nullable: false,
        onDelete: "CASCADE",
    })
    @JoinColumn({
        name: "user_id",
        referencedColumnName: "id",
    })
    user: Relation<User>;

    @Column({
        name: "password_hash",
        type: "text",
        select: false,
    })
    passwordHash: string;

    @Column({
        name: "hash_params",
        type: "jsonb",
        default: () => "'{}'::jsonb",
    })
    hashParams: Record<string, unknown>;

    @Column({
        name: "breached_check_at",
        type: "timestamptz",
        nullable: true,
    })
    breachedCheckAt: Date | null;

    @Column({
        name: "must_change",
        type: "boolean",
        default: false,
    })
    mustChange: boolean;

    @Column({
        name: "updated_at",
        type: "timestamptz",
        default: () => "CURRENT_TIMESTAMP",
    })
    updatedAt: Date;
}
