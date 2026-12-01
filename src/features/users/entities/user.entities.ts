
import {
    Check,
    Column,
    Entity,
    Index,
    OneToMany,
    Relation,
} from "typeorm";

import { AuditEntity } from "../../../common/entities/audit.entities.js";
import { enumCheck } from "../../../common/utils/enum-check.utils.js";
import { UserStatus } from "../enums/user.enums.js";
import { VerificationToken } from "./verification-token.entities.js";
import { UserSession } from "./session.entities.js";
import { UserDevice } from "./user-device.entities.js";

@Entity("users")

@Index("UQ_USERS_EMAIL", ["email"], { unique: true, })
@Index("IDX_USERS_STATUS", ["status"])
@Check("CK_USERS_EMAIL", `LENGTH("email") BETWEEN 5 AND 254`,)
@Check("CK_USERS_STATUS", `"status" IN (${enumCheck(UserStatus)})`,)
@Check("CK_USERS_NAME", `"name" IS NULL OR ("name" = BTRIM("name") AND LENGTH("name") BETWEEN 2 AND 100)`,)

export class User extends AuditEntity {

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
        name: "profile",
        type: "text",
        nullable: true,
    })
    profile: string | null;

    @Column({
        name: "password",
        type: "text",
        select: false,
    })
    password: string;

    @Column({
        type: "varchar",
        length: 20,
        default: UserStatus.PENDING,
    })
    status: UserStatus;

    @Column({
        name: "last_login_at",
        type: "timestamptz",
        nullable: true,
    })
    lastLoginAt: Date | null;

    @OneToMany(() => VerificationToken, (item) => item.user)
    verificationTokens: Relation<VerificationToken[]>;

    @OneToMany(() => UserSession, (item) => item.user)
    sessions: Relation<UserSession[]>;

    @OneToMany(() => UserDevice, (item) => item.user)
    devices: Relation<UserDevice[]>;
}
