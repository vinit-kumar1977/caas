import express from "express";
import router from "./routes/index.routes.js";
import { notFoundMiddleware } from "./common/middlewares/not-found.middlewares.js";
import { errorHandler } from "./common/errors/error-handler.errors.js";
import { requestMetaMiddleware } from "./common/middlewares/request-meta.middlewares.js";
import swaggerRouter from "./features/routes/swagger.routes.js"
import envConfigurations from "./configs/env.configs.js";
import cors from "cors";

const app = express();

app.set("trust proxy", envConfigurations.TRUST_PROXY === "true");
app.disable("x-powered-by");
app.use(express.json({
    limit: "8kb",
    strict: true,
    type: "application/json"
}));
app.use(cors({
  origin: "*",
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization", "X-Requested-With"],
}));
app.use(requestMetaMiddleware);
app.use("/api/v1",swaggerRouter)
app.use('/api',router);
app.use(notFoundMiddleware);
app.use(errorHandler);

export default app