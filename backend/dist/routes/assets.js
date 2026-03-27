import { Router } from "express";
import { Asset } from "../models/Asset.js";
import { z } from "zod";
import { seedYahooAssetsIfEmpty } from "../seed/seedYahooAssets.js";
export const assetsRouter = Router();
assetsRouter.get("/", async (_req, res) => {
    const assets = await Asset.find().sort({ assetClass: 1, name: 1 }).lean();
    res.json({ assets });
});
assetsRouter.get("/:key", async (req, res) => {
    const asset = await Asset.findOne({ key: req.params.key }).lean();
    if (!asset)
        return res.status(404).json({ ok: false, error: "Asset not found" });
    return res.json({ asset });
});
assetsRouter.post("/seed", async (req, res) => {
    const q = z.object({ force: z.coerce.boolean().optional() }).safeParse(req.query);
    const force = q.success ? (q.data.force ?? false) : false;
    if (force) {
        await Asset.deleteMany({});
    }
    await seedYahooAssetsIfEmpty();
    const count = await Asset.countDocuments({});
    res.json({ ok: true, assets: count });
});
assetsRouter.post("/", async (req, res) => {
    const body = z
        .object({
        key: z.string().min(1),
        yahooSymbol: z.string().min(1).optional(),
        name: z.string().min(1),
        assetClass: z.string().min(1).default("commodities"),
        provider: z.literal("yahoo").default("yahoo"),
        unit: z.string().min(1).optional(),
        currency: z.string().min(1).optional(),
        isActive: z.boolean().optional(),
    })
        .parse(req.body);
    const exists = await Asset.findOne({ key: body.key }).lean();
    if (exists)
        return res.status(409).json({ ok: false, error: "Asset key already exists" });
    const unit = body.unit ?? body.currency ?? "USD";
    const yahooSymbol = body.yahooSymbol ?? body.key;
    const created = await Asset.create({
        key: body.key,
        name: body.name,
        assetClass: body.assetClass,
        provider: "yahoo",
        unit,
        yahooSymbol,
        isActive: body.isActive ?? true,
    });
    return res.status(201).json({ ok: true, asset: created });
});
