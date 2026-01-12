import express from "express";
import appRoutes from "./routes";
import { errorHandler } from "./middlewares/errorHandler";
import { env } from "./configs/env";
import { winstonLogger } from "./utils/logger";
import { APIError } from "./utils/APIError";
import { startRedis } from "./configs/redis";

const app = express();

app.use(express.json());

app.use("/api", appRoutes);

app.use("", (_req, _res) => {
    throw APIError.NotFound("Route Not found");
})

app.use(errorHandler);

export default app;