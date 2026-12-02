
import * as argon2 from "argon2";

export const ARGON2_OPTIONS = {
    algorithm: "argon2id" as const,
    version: 19,
    memoryCost: 65536,
    timeCost: 3,
    parallelism: 1,
    hashLength: 32,
    saltLength: 16,
} as const;

function validatePassword(password: string): void {
    if (typeof password !== "string" || password.length === 0) {
        throw new Error("Password must be a non-empty string.");
    }

    if (Buffer.byteLength(password, "utf8") > 1024) {
        throw new Error("Password exceeds the maximum supported size.");
    }
}

export async function hashPassword(
    password: string,
): Promise<string> {
    validatePassword(password);

    try {
        return await argon2.hash(password, ARGON2_OPTIONS);
    } catch (error) {
        throw new Error("Password hashing failed.", {
            cause: error,
        });
    }
}

export async function verifyPassword(
    password: string,
    passwordHash: string,
): Promise<boolean> {
    validatePassword(password);

    if (
        typeof passwordHash !== "string" ||
        !passwordHash.startsWith("$argon2id$")
    ) {
        return false;
    }

    try {
        return await argon2.verify(passwordHash, password);
    } catch {
        // Do not expose stored hash parsing details to callers.
        return false;
    }
}

export function needsPasswordRehash(
    passwordHash: string,
): boolean {
    if (
        typeof passwordHash !== "string" ||
        !passwordHash.startsWith("$argon2id$")
    ) {
        return true;
    }

    try {
        return argon2.needsRehash(
            passwordHash,
            ARGON2_OPTIONS,
        );
    } catch {
        return true;
    }
}

export async function verifyAndRehashPassword(
    password: string,
    passwordHash: string,
): Promise<{
    verified: boolean;
    replacementHash: string | null;
}> {
    const verified = await verifyPassword(
        password,
        passwordHash,
    );

    if (!verified) {
        return {
            verified: false,
            replacementHash: null,
        };
    }

    if (!needsPasswordRehash(passwordHash)) {
        return {
            verified: true,
            replacementHash: null,
        };
    }

    const replacementHash = await hashPassword(password);

    return {
        verified: true,
        replacementHash,
    };
}
