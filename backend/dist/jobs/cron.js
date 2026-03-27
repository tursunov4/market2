import cron from "node-cron";
import { syncYahoo } from "../services/yahooSync.js";
import { env } from "../lib/env.js";
export function startCron() {
    cron.schedule(env.CRON_SCHEDULE, async () => {
        try {
            await syncYahoo(60);
            console.log("[cron] Yahoo sync OK");
        }
        catch (e) {
            console.error("[cron] Yahoo sync failed", e);
        }
    });
    console.log(`⏱️ Yahoo sync schedule: ${env.CRON_SCHEDULE}`);
}
