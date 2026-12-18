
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
import { enumCheck } from "../../../common/utils/enum-check.utils.js";
import { AuthProvider } from "../enums/user.enums.js";

@Entity("auth_identities")

@Index(
    "UQ_AUTH_IDENTITIES_PROVIDER_SUBJECT_CONNECTION",
    ["provider", "providerSubject"],
    {
        unique: true,
    },
)

@Index("IDX_AUTH_IDENTITIES_USER_ID", ["userId"])

@Check(
    "CK_AUTH_IDENTITIES_PROVIDER",
    `"provider" IN (${enumCheck(AuthProvider)})`,
)

@Check(
    "CK_AUTH_IDENTITIES_PROVIDER_SUBJECT",
    `
    CHAR_LENGTH("provider_subject") BETWEEN 1 AND 512
    AND "provider_subject" = BTRIM("provider_subject")
    `,
)

@Check(
    "CK_AUTH_IDENTITIES_RAW_PROFILE",
    `
    "raw_profile" IS NULL
    OR jsonb_typeof("raw_profile") = 'object'
    `,
)

export class AuthIdentity extends TimestampEntity {

    @Column({
        name: "user_id",
        type: "uuid",
    })
    userId: string;

    @ManyToOne(() => User, (user) => user.authIdentities, {
        nullable: false,
        onDelete: "CASCADE",
    })
    @JoinColumn({
        name: "user_id",
        referencedColumnName: "id",
    })
    user: Relation<User>;

    @Column({
        name: "provider",
        type: "varchar",
        length: 20,
    })
    provider: AuthProvider;

    @Column({
        name: "provider_subject",
        type: "varchar",
        length: 512,
    })
    providerSubject: string;

    @Column({
        name: "raw_profile",
        type: "jsonb",
        nullable: true,
        select: false,
    })
    rawProfile: Record<string, unknown> | null;
}
