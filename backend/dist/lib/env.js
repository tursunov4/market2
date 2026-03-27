import { z } from "zod";
const EnvSchema = z.object({
    PORT: z.coerce.number().default(4000),
    MONGODB_URI: z.string().min(1),
    CORS_ORIGIN: z.string().default("http://localhost:3000"),
    CRON_SCHEDULE: z.string().default("10 6 * * *"),
    AUTO_SEED_ASSETS: z.coerce.boolean().default(true),
    AUTO_SYNC_ON_START: z.coerce.boolean().default(true),
    INIT_SYNC_DAYS: z.coerce.number().int().min(1).max(3650).default(180),
});
export const env = EnvSchema.parse(process.env);
