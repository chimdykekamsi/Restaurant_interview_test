import app from "./app";
import { env } from "./configs/env";
import { startRedis } from "./configs/redis";
import { winstonLogger } from "./utils/logger";

startRedis()

app.listen(env.PORT, () => {
    winstonLogger.info("Restaurant server running", { port: env.PORT, environment: env.NODE_ENV });
})