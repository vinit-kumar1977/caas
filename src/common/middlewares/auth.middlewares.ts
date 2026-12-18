import { RequestHandler } from "express";
import { AppError } from "../errors/app.errors.js";
import { asyncHandler } from "../errors/async-handler.errors.js";
import { verifyAccessToken } from "../utils/token.utils.js";
import { authenticationRepository } from "../../features/authentications/repositories/auth.repositories.js";
import { UserStatus } from "../../features/users/enums/user.enums.js";

function getBearerToken(req: Parameters<RequestHandler>[0]): string {
  const authorization = req.get("authorization");
  if (!authorization) {
    throw new AppError("Authentication required.", 401);
  }
  const [scheme, token, ...extra] = authorization.trim().split(/\s+/);
  if (scheme?.toLowerCase() !== "bearer" || !token || extra.length > 0) {
    throw new AppError("Invalid authorization header.", 401);
  }
  return token;
}

export const requireSuperUser: RequestHandler = asyncHandler(
  async (req, res, next) => {
    let payload;
    try {
      const token = getBearerToken(req);
      payload = (await verifyAccessToken(token)).payload;
    } catch (error) {
      if (error instanceof AppError) throw error;
      throw new AppError("Invalid or expired access token.", 401);
    }

    const userId = payload.sub;
    const sessionId =
      typeof payload.sessionId === "string" ? payload.sessionId : null;
    if (!userId || !sessionId) {
      throw new AppError("Invalid access token.", 401);
    }

    const user = await authenticationRepository.findUserById(userId);
    if (!user || user.status !== UserStatus.ACTIVE) {
      throw new AppError("User is unavailable.", 403);
    }
    const session =
      await authenticationRepository.findActiveSessionById(sessionId, userId);
    if (!session) {
      throw new AppError("Session is unavailable.", 401);
    }
    if (!user.isSuperUser && !user.isAdmin) {
      throw new AppError("Superuser access required.", 403);
    }

    res.locals.auth = {
      userId,
      sessionId,
      isSuperUser: true,
    };
    next();
  },
);
