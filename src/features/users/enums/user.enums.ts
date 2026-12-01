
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
