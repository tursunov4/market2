import { Asset } from "../models/Asset.js";
import { PricePoint } from "../models/PricePoint.js";
import { startOfDayUTC, addDaysUTC } from "../lib/date.js";
import { yahooDailyHistory } from "../providers/yahoo.js";

export async function syncYahoo(days: number) {
  const assets = await Asset.find({ isActive: true, provider: "yahoo" }).lean();
  if (!assets.length) return { ok: true, assets: 0, points: 0, skipped: 0, errors: [] as any[] };

  const end = startOfDayUTC(new Date());
  const start = addDaysUTC(end, -Math.max(1, days - 1));

  let totalOps = 0;
  let skipped = 0;
  const errors: Array<{ assetKey: string; symbol: string; error: string }> = [];

  for (const a of assets) {
    const symbol = (a as any).yahooSymbol || (a as any).key;

    try {
      const rows = await yahooDailyHistory(symbol, start, addDaysUTC(end, 1));
      const ops: any[] = [];

      for (const r of rows) {
        if (!r?.date) continue;
        const day = startOfDayUTC(r.date);
        const value = Number((r as any).value);
        if (!Number.isFinite(value)) continue;

        ops.push({
          updateOne: {
            filter: { assetKey: (a as any).key, date: day },
            update: { $set: { assetKey: (a as any).key, date: day, value, source: "yahoo" } },
            upsert: true,
          },
        });
      }

      if (ops.length) {
        await PricePoint.bulkWrite(ops, { ordered: false });
        totalOps += ops.length;
      } else {
        skipped++;
      }
    } catch (e: any) {
      skipped++;
      errors.push({
        assetKey: (a as any).key,
        symbol,
        error: String(e?.message || e),
      });
      continue;
    }
  }

  return {
    ok: errors.length === 0,
    assets: assets.length,
    points: totalOps,
    skipped,
    errors,
    range: { start: start.toISOString().slice(0, 10), end: end.toISOString().slice(0, 10) },
  };
}
