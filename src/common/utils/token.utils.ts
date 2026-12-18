import { createSecretKey } from "node:crypto";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import {
  importPKCS8,
  importSPKI,
  jwtVerify,
  SignJWT,
} from "jose";
import envConfigurations from "../../configs/env.configs.js";

export interface AccessTokenClaims {
  userId: string;
  sessionId: string;
  isSuperUser: boolean;
}

const DEFAULT_ALGORITHM = "HS256";
const DEFAULT_ACCESS_TOKEN_EXPIRY_SECONDS = 15 * 60;

function getAlgorithm(): string {
  return envConfigurations.JWT_ALGORITHM || DEFAULT_ALGORITHM;
}

export function getAccessTokenExpirySeconds(): number {
  const configuredExpiration =
    envConfigurations.JWT_ACCESS_TOKEN_EXPIRES_IN?.trim() ||
    String(DEFAULT_ACCESS_TOKEN_EXPIRY_SECONDS);

  if (/^\d+$/.test(configuredExpiration)) {
    return Number(configuredExpiration);
  }

  const duration = /^(\d+(?:\.\d+)?)\s*(s|m|h|d)$/i.exec(
    configuredExpiration,
  );
  if (!duration) {
    throw new Error(
      "JWT_ACCESS_TOKEN_EXPIRES_IN must be seconds or a duration such as 15m.",
    );
  }

  const value = Number(duration[1]);
  const multipliers: Record<string, number> = {
    s: 1,
    m: 60,
    h: 60 * 60,
    d: 24 * 60 * 60,
  };
  return value * multipliers[duration[2].toLowerCase()];
}

function readKey(
  inlineKey: string | undefined,
  keyPath: string | undefined,
  environmentName: string,
): string {
  const key = inlineKey?.trim();
  if (key) return key;

  const path = keyPath?.trim();
  if (path) {
    return readFileSync(resolve(process.cwd(), path), "utf8").trim();
  }

  throw new Error(
    `${environmentName} or ${environmentName}_PATH is required for authentication.`,
  );
}

function getPrivateKey(): string {
  return readKey(
    envConfigurations.JWT_PRIVATE_KEY,
    envConfigurations.JWT_PRIVATE_KEY_PATH,
    "JWT_PRIVATE_KEY",
  );
}

async function getSigningKey() {
  const algorithm = getAlgorithm();
  const secret = getPrivateKey();
  if (algorithm === "HS256" || algorithm === "HS384" || algorithm === "HS512") {
    return createSecretKey(Buffer.from(secret));
  }
  return importPKCS8(secret.replace(/\\n/g, "\n"), algorithm);
}

async function getVerificationKey() {
  const algorithm = getAlgorithm();
  const secret = getPrivateKey();
  if (algorithm === "HS256" || algorithm === "HS384" || algorithm === "HS512") {
    return createSecretKey(Buffer.from(secret));
  }
  const publicKey = readKey(
    envConfigurations.JWT_PUBLIC_KEY,
    envConfigurations.JWT_PUBLIC_KEY_PATH,
    "JWT_PUBLIC_KEY",
  );
  return importSPKI(publicKey.replace(/\\n/g, "\n"), algorithm);
}

export async function signAccessToken(
  claims: AccessTokenClaims,
): Promise<string> {
  const algorithm = getAlgorithm();
  const expiration =
    Math.floor(Date.now() / 1000) + getAccessTokenExpirySeconds();
  const jwt = new SignJWT({
    sessionId: claims.sessionId,
    isSuperUser: claims.isSuperUser,
  })
    .setProtectedHeader({ alg: algorithm })
    .setSubject(claims.userId)
    .setIssuedAt()
    .setExpirationTime(expiration);

  if (envConfigurations.JWT_ISSUER) {
    jwt.setIssuer(envConfigurations.JWT_ISSUER);
  }
  if (envConfigurations.JWT_AUDIENCE) {
    jwt.setAudience(envConfigurations.JWT_AUDIENCE);
  }

  return jwt.sign(await getSigningKey());
}

export async function verifyAccessToken(token: string) {
  const algorithm = getAlgorithm();
  const options: Parameters<typeof jwtVerify>[2] = {
    algorithms: [algorithm],
  };
  if (envConfigurations.JWT_ISSUER) {
    options.issuer = envConfigurations.JWT_ISSUER;
  }
  if (envConfigurations.JWT_AUDIENCE) {
    options.audience = envConfigurations.JWT_AUDIENCE;
  }
  return jwtVerify(token, await getVerificationKey(), options);
}