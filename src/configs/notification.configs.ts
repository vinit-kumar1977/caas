import envConfigurations from "./env.configs.js";

export const emailConfigs = {
    SMTP_ENABLED: envConfigurations.SMTP_ENABLED === "true",
    SMTP_HOST: envConfigurations.SMTP_HOST || "",
    SMTP_PORT: parseInt(envConfigurations.SMTP_PORT || "587", 10),
    SMTP_SECURE: envConfigurations.SMTP_SECURE === "true",
    SMTP_USER: envConfigurations.SMTP_USER || "",
    SMTP_PASS: envConfigurations.SMTP_PASS || "",
    SMTP_FROM: envConfigurations.SMTP_FROM || "",
}


