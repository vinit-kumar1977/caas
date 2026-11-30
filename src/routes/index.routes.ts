import { Router } from "express";
import type { Request, Response } from "express";
import envConfigurations from "../configs/env.configs.js";
import mainRoutes from "../features/routes/index.routes.js";
import swaggerRouter from "../features/routes/swagger.routes.js";
const router = Router();

const healthHandler = (_req: Request, res: Response) => {
    return res.status(200).json({
        success: true,
        status: "healthy",
        message: "Service is running successfully",
        timestamp: new Date().toISOString(),
        environment: envConfigurations.APP_ENV || "development",
    });
};

router.get("/health", healthHandler);
router.get("/v1/health", healthHandler);
router.get("/v1", swaggerRouter);
router.use("/", mainRoutes);

export default router;