import Redis from "ioredis";
import { env } from "./env"; // or use process.env
import { winstonLogger } from "@/utils/logger";
import { APIError } from "@/utils/APIError";
export let redis: Redis;


export const startRedis = () => {
    redis = new Redis(env.REDIS_URL, {
        maxRetriesPerRequest: null,
        enableReadyCheck: true,
    });

    redis.on("connect", () => {
        winstonLogger.info("✅ Redis connected");
    });

    redis.on("error", (err: APIError) => {
        winstonLogger.error("Redis Error:", err);
    });
};
