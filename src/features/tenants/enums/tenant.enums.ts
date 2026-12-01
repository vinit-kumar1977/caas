export enum SubscriptionStatus {
  DRAFT = "draft",
  TRIALING = "trialing",
  ACTIVE = "active",
  PAST_DUE = "past_due",
  PAUSED = "paused",
  CANCELLED = "cancelled",
  EXPIRED = "expired",
}

export enum TenantStatus {
  ACTIVE = "active",
  INACTIVE = "inactive",
  SUSPENDED = "suspended",
  ARCHIVED = "archived",
}

export enum TenantProductStatus {
  ACTIVE = "active",
  INACTIVE = "inactive",
}

export enum TenantEntitlementOverrideType {
  GRANT = "GRANT",
  DENY = "DENY",
  CONFIGURE = "CONFIGURE",
}

export enum TenantEntitlementOverrideStatus {
  ACTIVE = "ACTIVE",
  REVOKED = "REVOKED",
}