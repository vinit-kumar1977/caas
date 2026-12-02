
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

@Entity("webauthn_credentials")

@Index(
    "UQ_WEBAUTHN_CREDENTIALS_CREDENTIAL_ID",
    ["credentialId"],
    { unique: true },
)

@Index(
    "IDX_WEBAUTHN_CREDENTIALS_USER_ID",
    ["userId"],
)

@Check(
    "CK_WEBAUTHN_CREDENTIALS_COUNTER",
    `"counter" >= 0`,
)

@Check(
    "CK_WEBAUTHN_CREDENTIALS_STATUS",
    `"status" IN ('pending', 'active', 'disabled')`,
)

export class WebauthnCredential extends TimestampEntity {
    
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
        name: "credential_id",
        type: "bytea",
    })
    credentialId: Buffer;

    @Column({
        name: "public_key",
        type: "bytea",
        select: false,
    })
    publicKey: Buffer;

    @Column({
        name: "counter",
        type: "bigint",
        default: 0,
    })
    counter: string;

    @Column({
        name: "transports",
        type: "text",
        array: true,
        nullable: true,
    })
    transports: string[] | null;

    @Column({
        name: "status",
        type: "varchar",
        length: 20,
        default: "pending",
    })
    status: string;

}
