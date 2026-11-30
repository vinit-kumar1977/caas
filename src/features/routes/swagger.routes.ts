import { Router } from "express";
import swaggerUi from "swagger-ui-express";
import { createSwaggerSpec } from "../../configs/swagger/swagger.config.js";

const router = Router();

router.get("/docs.json", (req, res) => {
    const host = req.get("host");
    if (!host) {
        return res.status(400).json({ message: "The request host is required." });
    }

    const protocols = req.protocol === "https"
        ? ["https", "http"]
        : ["http", "https"];
    const servers = protocols.map((protocol) => ({
        url: new URL("/api/v1", `${protocol}://${host}`).toString(),
        description: `${protocol.toUpperCase()} server`,
    }));
    return res.json(createSwaggerSpec(undefined, servers));
});

router.use(
    "/docs",
    swaggerUi.serve,
    swaggerUi.setup(undefined, {
        explorer: true,
        customSiteTitle: "CAAS API Documentation",
        swaggerUrl: "/api/v1/docs.json",
        swaggerOptions: {
            docExpansion: "list",
            persistAuthorization: true,
        },
    }),
);

export default router;