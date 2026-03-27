import { Router } from "express";
import { z } from "zod";
import { syncYahoo } from "../services/yahooSync.js";
export const providerRouter = Router();
providerRouter.get("/yahoo/status", async (_req, res) => {
    res.json({ enabled: true });
});
providerRouter.post("/yahoo/sync", async (req, res) => {
    const q = z.object({ days: z.coerce.number().int().min(1).max(365).default(60) }).safeParse(req.query);
    const days = q.success ? q.data.days : 60;
    try {
        const r = await syncYahoo(days);
        res.json(r);
    }
    catch (e) {
        res.status(500).json({ ok: false, error: e?.message ?? "Yahoo sync failed" });
    }
});
