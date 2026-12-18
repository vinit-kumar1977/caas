import { createHash, randomBytes } from "node:crypto";
import { EntityManager } from "typeorm";
import { AppError } from "../../../common/errors/app.errors.js";
import { AppDataSource } from "../../../infrastructures/database/data-source.database.js";
import envConfigurations from "../../../configs/env.configs.js";
import { hashPassword } from "../../../common/utils/password.utils.js";
import { UserStatus } from "../../users/enums/user.enums.js";
import { NotificationChannel } from "../../notifications/enums/notification.enums.js";
import { NotificationRequestPayload } from "../../notifications/enums/notification.enums.js";
import {
  superUserBootstrapRepository,
  SuperUserBootstrapRepository,
} from "../repositories/super-user-bootstrap.repositoris.js";
import {
  PlatformPermissionStatus,
  PlatformRoleStatus,
} from "../enums/platform.enums.js";

export interface SuperUserBootstrapResult {
  created: boolean;
  invitationSent: boolean;
}

export interface SuperUserNotificationSetup {
  enqueue(payload: NotificationRequestPayload): Promise<unknown>;
  processNext(): Promise<boolean>;
}

const INVITATION_DURATION_MS = 72 * 60 * 60 * 1000;

const DEFAULT_PLATFORM_PERMISSIONS = [
  ["platform_users", "create"],
  ["platform_users", "read"],
  ["platform_users", "update"],
  ["platform_users", "delete"],
  ["platform_roles", "create"],
  ["platform_roles", "read"],
  ["platform_roles", "update"],
  ["platform_roles", "delete"],
  ["platform_roles", "assign_permissions"],
  ["platform_permissions", "create"],
  ["platform_permissions", "read"],
  ["platform_permissions", "update"],
  ["platform_permissions", "delete"],
  ["products", "create"],
  ["products", "read"],
  ["products", "update"],
  ["products", "delete"],
  ["modules", "create"],
  ["modules", "read"],
  ["modules", "update"],
  ["modules", "delete"],
  ["feature_catalogs", "create"],
  ["feature_catalogs", "read"],
  ["feature_catalogs", "update"],
  ["feature_catalogs", "delete"],
  ["tenants", "create"],
  ["tenants", "read"],
  ["tenants", "update"],
  ["tenants", "delete"],
  ["users", "create"],
  ["users", "read"],
  ["users", "update"],
  ["users", "delete"],
  ["notifications", "send_email"],
  ["notifications", "send_sms"],
  ["notifications", "send_whatsapp"],
  ["notifications", "send_push"],
  ["notifications", "send_in_app"],
  ["notifications", "send_slack"],
  ["notifications", "send_webhook"],
] as const;

export class SuperUserBootstrapService {
  constructor(
    private readonly repo: SuperUserBootstrapRepository =
      superUserBootstrapRepository,
  ) {}

  async run(
    notificationSetup?: SuperUserNotificationSetup,
  ): Promise<SuperUserBootstrapResult> {
    if (
      envConfigurations.BOOTSTRAP_SUPER_USER_ENABLED?.toLowerCase() !== "true"
    ) {
      return { created: false, invitationSent: false };
    }

    const email = envConfigurations.BOOTSTRAP_SUPER_USER_EMAIL?.trim();
    if (!email) {
      throw new AppError(
        "BOOTSTRAP_SUPER_USER_EMAIL is required.",
        500,
      );
    }
    const inviteUrl =
      envConfigurations.BOOTSTRAP_SUPER_USER_INVITE_URL?.trim();
    if (!inviteUrl) {
      throw new AppError(
        "BOOTSTRAP_SUPER_USER_INVITE_URL is required.",
        500,
      );
    }

    const token = randomBytes(32).toString("hex");
    const tokenHash = createHash("sha256").update(token).digest("hex");
    const expiresAt = new Date(Date.now() + INVITATION_DURATION_MS);

    const result = await AppDataSource.transaction(
      async (manager: EntityManager) => {
        const role = await this.ensureSuperUserRole(manager);
        const existing = await this.repo.findByEmail(email, manager);
        if (existing) {
          if (!existing.isPlatformUser || !existing.isSuperUser) {
            throw new AppError(
              "Bootstrap email belongs to a non-platform user.",
              409,
            );
          }
          await this.repo.assignRoleToUser(existing.id, role.id, manager);
          if (existing.status === UserStatus.ACTIVE) {
            return { created: false, invitationId: null, token: null };
          }
          await this.repo.deleteInvitationsByUserId(existing.id, manager);
          const invitation = await this.repo.saveInvitation(
            existing,
            tokenHash,
            expiresAt,
            manager,
          );
          return {
            created: false,
            invitationId: invitation.id,
            token,
          };
        }

        const placeholderHash = await hashPassword(randomBytes(32).toString("hex"));
        const user = this.repo.createUser(
          {
            email,
            name:
              envConfigurations.BOOTSTRAP_SUPER_USER_NAME?.trim() ||
              "Platform Super User",
            status: UserStatus.PENDING,
            isPlatformUser: true,
            isSuperUser: true,
          },
          manager,
        );
        const savedUser = await this.repo.saveUser(user, manager);
        await this.repo.assignRoleToUser(savedUser.id, role.id, manager);
        await this.repo.savePasswordCredential(
          savedUser,
          placeholderHash,
          manager,
        );
        await this.repo.saveEmail(savedUser, email, manager);
        const invitation = await this.repo.saveInvitation(
          savedUser,
          tokenHash,
          expiresAt,
          manager,
        );
        return {
          created: true,
          invitationId: invitation.id,
          token,
        };
      },
    );

    if (!result.token || !result.invitationId) {
      return { created: result.created, invitationSent: false };
    }

    try {
      if (!notificationSetup) {
        throw new AppError(
          "Notification setup is required for superuser invitation.",
          500,
        );
      }
      await this.sendInvitation(
        email,
        inviteUrl,
        result.token,
        notificationSetup,
      );
      return { created: result.created, invitationSent: true };
    } catch (error) {
      await this.repo.deleteInvitation(result.invitationId);
      throw error;
    }
  }

  private async ensureSuperUserRole(manager: EntityManager) {
    await this.ensurePlatformPermissions(manager);

    let role = await this.repo.findRoleByCode("super_user", manager);
    if (!role) {
      role = this.repo.createRole(
        {
          code: "super_user",
          name: "Super User",
          description: "Automatically managed full-access superuser role",
          status: PlatformRoleStatus.ACTIVE,
          isSystem: true,
        },
        manager,
      );
      role = await this.repo.saveRole(role, manager);
    }

    const permissions = await this.repo.findActivePermissions(manager);
    const existingMappings =
      await this.repo.findRolePermissionIds(role.id, manager);
    const existingPermissionIds = new Set(
      existingMappings.map(({ permissionId }) => permissionId),
    );
    const missingMappings = permissions
      .filter(({ id }) => !existingPermissionIds.has(id))
      .map((permission) =>
        this.repo.createRolePermission(role!, permission, manager),
      );
    if (missingMappings.length > 0) {
      await this.repo.saveRolePermissions(missingMappings, manager);
    }
    return role;
  }

  private async ensurePlatformPermissions(manager: EntityManager) {
    for (const [resource, action] of DEFAULT_PLATFORM_PERMISSIONS) {
      const code = `${resource}.${action}`;
      const existing = await this.repo.findPermissionByCode(code, manager);
      if (existing) continue;

      const permission = this.repo.createPermission(
        {
          code,
          name: `${resource.replaceAll("_", " ")} ${action.replaceAll("_", " ")}`,
          resource,
          action,
          description: `Allows ${action.replaceAll("_", " ")} on ${resource.replaceAll("_", " ")}`,
          status: PlatformPermissionStatus.ACTIVE,
          isSystem: true,
        },
        manager,
      );
      await this.repo.savePermission(permission, manager);
    }
  }

  private async sendInvitation(
    email: string,
    inviteUrl: string,
    token: string,
    notificationSetup: SuperUserNotificationSetup,
  ): Promise<void> {
    const url = `${inviteUrl}${encodeURIComponent(token)}`;
    await notificationSetup.enqueue({
      channel: NotificationChannel.EMAIL,
      tenantId: "00000000-0000-0000-0000-000000000000",
      productId: "00000000-0000-0000-0000-000000000000",
      to: email,
      subject: "Set your CAAS superuser password",
      html: `<p>You have been invited as the first CAAS superuser.</p><p><a href="${url}">Create your password</a></p><p>This link expires in 72 hours and can be used once.</p>`,
      text: `Create your CAAS superuser password: ${url}`,
    });
    const processed = await notificationSetup.processNext();
    if (!processed) {
      throw new AppError(
        "Superuser invitation notification could not be processed.",
        500,
      );
    }
  }
}

export const superUserBootstrapService = new SuperUserBootstrapService();
