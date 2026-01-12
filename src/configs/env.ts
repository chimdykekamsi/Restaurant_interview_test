import { z } from "zod";
import "dotenv/config";
import { winstonLogger } from "@/utils/logger";

const envSchema = z.object({
    NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
    PORT: z.coerce.number().default(4000),
    DATABASE_URL: z.string().url({ message: "DATABASE_URL must be a valid URL" }),
    REDIS_URL: z.string().url({ message: "REDIS_URL must be a valid URL" }),
    CLIENT_URL: z.url()
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
    winstonLogger.error("❌ Invalid environment variables:", parsed.error.flatten().fieldErrors);
    process.exit(1);
}

export const env = parsed.data;