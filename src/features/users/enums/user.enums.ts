
export enum UserStatus {
  ACTIVE = "active",
  INACTIVE = "inactive",
  SUSPENDED = "suspended",
  PENDING = "pending",
  LOCKED = "locked",
}

export enum VerificationTokenPurpose {
  VERIFY_EMAIL = "verify_email",
  RESET_PASSWORD = "reset_password",
  MAGIC_LINK = "magic_link",
  INVITE = "invite",
  MFA_ENROLL = "mfa_enroll",
}

export enum AuthMethod {
  PASSWORD = "pwd",
  OTP = "otp",
  PASSKEY = "passkey",
  SSO = "sso",
  RECOVERY_CODE = "recovery_code",
}

export enum SessionRevokeReason {
  LOGOUT = "logout",
  LOGOUT_ALL = "logout_all",
  PASSWORD_CHANGED = "password_changed",
  SECURITY_EVENT = "security_event",
  ADMIN = "admin",
  REFRESH_TOKEN_REUSE = "refresh_token_reuse",
}


export enum UserTenantStatus {
  ACTIVE = "active",
  INACTIVE = "inactive",
}

export enum MfaFactorType {
  TOTP = "totp",
  SMS = "sms",
  EMAIL_OTP = "email_otp",
  WEBAUTHN = "webauthn",
}

export enum MfaFactorStatus {
  PENDING = "pending",
  ACTIVE = "active",
  DISABLED = "disabled",
}

export enum AuthProvider {
    GOOGLE = "google",
    GITHUB = "github",
    MICROSOFT = "microsoft",
    SAML = "saml",
    OIDC = "oidc",
}
