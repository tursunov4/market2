import "dotenv/config";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import compression from "compression";
import morgan from "morgan";
import { connectDb } from "./lib/db.js";
import { env } from "./lib/env.js";
import { apiRouter } from "./routes/index.js";
import { startCron } from "./jobs/cron.js";
import { seedYahooAssetsIfEmpty } from "./seed/seedYahooAssets.js";
import { PricePoint } from "./models/PricePoint.js";
import { syncYahoo } from "./services/yahooSync.js";
async function main() {
    await connectDb(env.MONGODB_URI);
    if (env.AUTO_SEED_ASSETS) {
        await seedYahooAssetsIfEmpty();
    }
    if (env.AUTO_SYNC_ON_START) {
        const points = await PricePoint.estimatedDocumentCount();
        if (points === 0) {
            try {
                console.log(`⬇️ Initial Yahoo sync: ${env.INIT_SYNC_DAYS} days...`);
                await syncYahoo(env.INIT_SYNC_DAYS);
                console.log("✅ Initial Yahoo sync done");
            }
            catch (e) {
                console.error("⚠️ Initial Yahoo sync failed (you can run it manually via POST /api/provider/yahoo/sync)", e);
            }
        }
    }
    const app = express();
    app.use(helmet());
    app.use(compression());
    app.use(express.json({ limit: "1mb" }));
    app.use(morgan("dev"));
    app.use(cors({
        origin: env.CORS_ORIGIN,
        credentials: true,
    }));
    app.get("/health", (_req, res) => res.json({ ok: true, ts: new Date().toISOString() }));
    app.get("/api/health", (_req, res) => res.json({ ok: true, ts: new Date().toISOString() }));
    app.use("/api", apiRouter);
    app.listen(env.PORT, () => {
        console.log(`✅ API running on http://localhost:${env.PORT}`);
    });
    startCron();
}
main().catch((e) => {
    console.error("❌ Startup error:", e);
    process.exit(1);
});
