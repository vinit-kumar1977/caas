
import {
    Check,
    Column,
    Entity,
    Index,
    JoinColumn,
    ManyToOne,
    OneToMany,
    OneToOne,
    Relation,
} from "typeorm";

import { AuditEntity } from "../../../common/entities/audit.entities.js";
import { enumCheck } from "../../../common/utils/enum-check.utils.js";
import { UserStatus } from "../enums/user.enums.js";
import { VerificationToken } from "./verification-token.entities.js";
import { UserSession } from "./session.entities.js";
import { UserDevice } from "./user-device.entities.js";
import { UserTenant } from "./user-tenant.entities.js";
import { UserEmail } from "./user-email.entities.js";
import { PasswordCredential } from "./password-credential.entities.js";
import { AuthIdentity } from "./auth-identity.entities.js";
import { PlatformRole } from "../../platforms/entities/platform-role.entities.js";

@Entity("users")

@Index("UQ_USERS_EMAIL", ["email"], { unique: true, })
@Index("IDX_USERS_STATUS", ["status"])
@Index("IDX_USERS_LAST_LOGIN", ["lastLoginAt"])
@Index("IDX_USERS_SUPER_USER", ["isSuperUser"])
@Index("IDX_USERS_PLATFORM_ROLE", ["platformRoleId"])
@Check(
    "CK_USERS_EMAIL",
    `CHAR_LENGTH("email"::text) BETWEEN 5 AND 254
    AND "email"::text = BTRIM("email"::text)
    AND "email"::text !~ '[[:space:]]'
    AND "email"::text ~ '^[^@]+@[^@]+\\.[^@]+$'
    `)
@Check(
    "CK_USERS_NAME",
    `
    "name" = BTRIM("name")
    AND CHAR_LENGTH("name") BETWEEN 2 AND 100
    AND "name" !~ '[[:cntrl:]]'
    `)
@Check(
    "CK_USERS_PROFILE",
    `
    "profile" IS NULL
    OR (
        CHAR_LENGTH("profile") BETWEEN 1 AND 2048
        AND "profile" = BTRIM("profile")
    )`)

@Check("CK_USERS_STATUS", `"status" IN (${enumCheck(UserStatus)})`,)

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
        default: UserStatus.ACTIVE,
    })
    status: UserStatus;

    @Column({
        type: "boolean",
        default: false,
    })
    isAdmin: boolean;

    @Column({
        name: "is_platform_user",
        type: "boolean",
        default: false,
    })
    isPlatformUser: boolean;

    @Column({
        name: "is_super_user",
        type: "boolean",
        default: false,
    })
    isSuperUser: boolean;

    @Column({
        name: "platform_role_id",
        type: "uuid",
        nullable: true,
    })
    platformRoleId: string | null;

    @ManyToOne(() => PlatformRole, {
        nullable: true,
        onDelete: "SET NULL",
    })
    @JoinColumn({
        name: "platform_role_id",
        referencedColumnName: "id",
    })
    platformRole: Relation<PlatformRole> | null;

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

    @OneToMany(() => UserTenant, (item) => item.user)
    userTenants: Relation<UserTenant[]>;

    @OneToMany(() => UserEmail, (item) => item.user)
    emails: Relation<UserEmail[]>;

    @OneToOne(() => PasswordCredential, (item) => item.user)
    passwordCredential: Relation<PasswordCredential>;

    @OneToOne(() => AuthIdentity, (item) => item.user)
    authIdentities: Relation<AuthIdentity>;
}
