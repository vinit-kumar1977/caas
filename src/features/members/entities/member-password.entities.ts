// import {
//     Check,
//     Column,
//     Entity,
//     JoinColumn,
//     OneToOne,
//     PrimaryColumn,
//     Relation,
// } from "typeorm";

// import { PrimaryKey } from "../../../common/entities/primary-key.entities.js";
// import { Member } from "./member-entities.js";

// @Entity("member_passwords")
// @Check(
//     "CK_MEMBER_PASSWORDS_HASH",
//     `CHAR_LENGTH("password_hash") BETWEEN 20 AND 1024`
// )
// @Check(
//     "CK_MEMBER_PASSWORDS_HASH_PARAMS",
//     `jsonb_typeof("hash_params") = 'object'`
// )
// @Check(
//     "CK_MEMBER_PASSWORDS_BREACHED_CHECK",
//     `
//         "breached_check_at" IS NULL
//         OR "breached_check_at" <= CURRENT_TIMESTAMP
//     `
// )
// export class MemberPassword extends PrimaryKey {

//     @PrimaryColumn({
//         name: "member_id",
//         type: "uuid",
//     })
//     memberId: string;

//     @OneToOne(
//         () => Member,
//         {
//             nullable: false,
//             onDelete: "CASCADE",
//         }
//     )
//     @JoinColumn({
//         name: "member_id",
//         referencedColumnName: "id",
//     })
//     member: Relation<Member>;

//     @Column({
//         name: "password_hash",
//         type: "text",
//         select: false,
//     })
//     passwordHash: string;

//     @Column({
//         name: "hash_params",
//         type: "jsonb",
//         default: () => "'{}'::jsonb",
//     })
//     hashParams: Record<string, unknown>;

//     @Column({
//         name: "breached_check_at",
//         type: "timestamptz",
//         nullable: true,
//     })
//     breachedCheckAt: Date | null;

//     @Column({
//         name: "must_change",
//         type: "boolean",
//         default: false,
//     })
//     mustChange: boolean;

//     @Column({
//         name: "updated_at",
//         type: "timestamptz",
//         default: () => "CURRENT_TIMESTAMP",
//     })
//     updatedAt: Date;
// }