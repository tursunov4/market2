import { Router } from "express";
import { z } from "zod";
import { PricePoint } from "../models/PricePoint.js";
import { Asset } from "../models/Asset.js";
import { addDaysUTC, startOfDayUTC } from "../lib/date.js";
import { stringify } from "csv-stringify/sync";
import XLSX from "xlsx";

export const dataRouter = Router();

const QuerySchema = z.object({
  assetKeys: z.string().optional(),
  start: z.string().optional(),
  end: z.string().optional(),
});

function parseDateOr(d?: string) {
  if (!d) return undefined;
  const x = new Date(d);
  if (Number.isNaN(x.getTime())) return undefined;
  return startOfDayUTC(x);
}

function pctChange(curr: number, prev?: number) {
  if (prev === undefined || prev === 0) return null;
  return ((curr - prev) / prev) * 100;
}

function pivotRows(rows: any[]) {
  const dateSet = new Set<string>();
  const assetSet = new Set<string>();
  const map: Record<string, any> = {};

  rows.forEach((r) => {
    const date = r.date.toISOString().slice(0, 10);
    const asset = r.assetKey;
    dateSet.add(date);
    assetSet.add(asset);
    if (!map[date]) map[date] = { Date: date };
    map[date][asset] = r.value;
  });

  const dates = Array.from(dateSet).sort((a, b) => (a < b ? 1 : -1));
  const assets = Array.from(assetSet);
  const data = dates.map((d) => map[d]);
  return { data, assets };
}

async function getAtOrBefore(assetKey: string, day: Date) {
  return PricePoint.findOne({ assetKey, date: { $lte: day } }).sort({ date: -1 }).lean();
}

function pad2(n: number) {
  return String(n).padStart(2, "0");
}

function formatFullDateUTC(d: Date) {
  return `${d.getUTCFullYear()}-${pad2(d.getUTCMonth() + 1)}-${pad2(d.getUTCDate())}`;
}

function formatOverviewDate(point: { date: Date; updatedAt?: Date }) {
  const pointDate = new Date(point.date);
  const updated = point.updatedAt ? new Date(point.updatedAt) : null;
  if (updated) {
    return `${formatFullDateUTC(pointDate)} ${pad2(updated.getUTCHours())}:${pad2(updated.getUTCMinutes())}`;
  }
  return formatFullDateUTC(pointDate);
}

function formatTableDate(point: { date: Date }) {
  return formatFullDateUTC(new Date(point.date));
}

dataRouter.get("/overview", async (_req, res) => {
  const assets = await Asset.find({ isActive: true }).sort({ assetClass: 1, name: 1 }).lean();
  const today = startOfDayUTC(new Date());
  const rows = [] as any[];

  for (const asset of assets) {
    const last = await getAtOrBefore(asset.key, today);
    if (!last) continue;

    const anchor = startOfDayUTC(new Date(last.date));
    const prevDay = await getAtOrBefore(asset.key, addDaysUTC(anchor, -1));
    const prevWeek = await getAtOrBefore(asset.key, addDaysUTC(anchor, -7));
    const prevMonth = await getAtOrBefore(asset.key, addDaysUTC(anchor, -30));
    const prevYear = await getAtOrBefore(asset.key, addDaysUTC(anchor, -365));
    const ytdStart = new Date(Date.UTC(anchor.getUTCFullYear(), 0, 1));
    const ytd = await getAtOrBefore(asset.key, ytdStart);

    rows.push({
      key: asset.key,
      name: asset.name,
      assetClass: asset.assetClass,
      unit: asset.unit,
      price: last.value,
      dayChange: prevDay ? last.value - prevDay.value : null,
      dayChangePct: prevDay ? pctChange(last.value, prevDay.value) : null,
      weekly: prevWeek ? pctChange(last.value, prevWeek.value) : null,
      monthly: prevMonth ? pctChange(last.value, prevMonth.value) : null,
      ytd: ytd ? pctChange(last.value, ytd.value) : null,
      yoy: prevYear ? pctChange(last.value, prevYear.value) : null,
      date: last.date.toISOString().slice(0, 10),
      displayDate: formatOverviewDate(last),
      updatedAt: last.updatedAt ? new Date(last.updatedAt).toISOString() : null,
    });
  }

  res.json({ date: today, rows });
});

dataRouter.get("/timeseries", async (req, res) => {
  const q = QuerySchema.parse(req.query);
  const start = parseDateOr(q.start) ?? addDaysUTC(startOfDayUTC(new Date()), -30);
  const end = parseDateOr(q.end) ?? startOfDayUTC(new Date());
  const keys = q.assetKeys?.split(",").map((s) => s.trim()).filter(Boolean) ?? [];
  const keyFilter = keys.length ? { assetKey: { $in: keys } } : {};

  const rows = await PricePoint.find({ ...keyFilter, date: { $gte: start, $lte: end } })
    .sort({ assetKey: 1, date: 1 })
    .lean();

  res.json({
    start,
    end,
    rows: rows.map((r) => ({
      assetKey: r.assetKey,
      date: r.date.toISOString(),
      value: r.value,
      source: r.source,
    })),
  });
});

dataRouter.get("/table", async (req, res) => {
  const q = QuerySchema.parse(req.query);
  const start = parseDateOr(q.start) ?? addDaysUTC(startOfDayUTC(new Date()), -30);
  const end = parseDateOr(q.end) ?? startOfDayUTC(new Date());
  const keys = q.assetKeys?.split(",").map((s) => s.trim()).filter(Boolean) ?? [];
  const keyFilter = keys.length ? { assetKey: { $in: keys } } : {};

  const rows = await PricePoint.find({ ...keyFilter, date: { $gte: start, $lte: end } })
    .sort({ date: -1, assetKey: 1 })
    .lean();

  const table = rows.map((r) => ({
    asset: r.assetKey,
    date: r.date.toISOString().slice(0, 10),
    displayDate: formatOverviewDate(r),
    price: r.value,
    source: r.source,
  }));

  res.json({ start, end, table });
});

dataRouter.get("/kpi", async (_req, res) => {
  const keys = ["GOLD", "BRENT", "DXY", "EURUSD"];
  const end = startOfDayUTC(new Date());
  const assets = await Asset.find({ key: { $in: keys } }).lean();
  const map = new Map(assets.map((a) => [a.key, a]));
  const kpis = [] as any[];

  for (const k of keys) {
    const a = map.get(k);
    if (!a) continue;
    const last = await getAtOrBefore(k, end);
    if (!last) continue;
    const anchor = startOfDayUTC(new Date(last.date));
    const prev = await getAtOrBefore(k, addDaysUTC(anchor, -1));
    kpis.push({ key: k, name: a.name, assetClass: a.assetClass, last: last.value, daily: prev ? pctChange(last.value, prev.value) : null });
  }

  res.json({ date: end, kpis });
});

dataRouter.get("/export.csv", async (req, res) => {
  const q = QuerySchema.parse(req.query);
  const start = parseDateOr(q.start) ?? addDaysUTC(startOfDayUTC(new Date()), -30);
  const end = parseDateOr(q.end) ?? startOfDayUTC(new Date());
  const keys = q.assetKeys?.split(",").map((s) => s.trim()).filter(Boolean) ?? [];
  const keyFilter = keys.length ? { assetKey: { $in: keys } } : {};

  const rows = await PricePoint.find({ ...keyFilter, date: { $gte: start, $lte: end } })
    .sort({ assetKey: 1, date: 1 })
    .lean();

  const pivot = pivotRows(rows);
  const headers = ["Date", ...pivot.assets];

  const csv = stringify(
    pivot.data.map((r: any) => {
      const obj: any = {};
      headers.forEach((h) => {
        obj[h] = r[h] ?? "";
      });
      return obj;
    }),
    { header: true, columns: headers }
  );

  res.setHeader("Content-Type", "text/csv");
  res.setHeader("Content-Disposition", `attachment; filename="market-monitor.csv"`);
  res.send(csv);
});

dataRouter.get("/export.xlsx", async (req, res) => {
  const q = QuerySchema.parse(req.query);
  const start = parseDateOr(q.start) ?? addDaysUTC(startOfDayUTC(new Date()), -30);
  const end = parseDateOr(q.end) ?? startOfDayUTC(new Date());
  const keys = q.assetKeys?.split(",").map((s) => s.trim()).filter(Boolean) ?? [];
  const keyFilter = keys.length ? { assetKey: { $in: keys } } : {};

  const rows = await PricePoint.find({ ...keyFilter, date: { $gte: start, $lte: end } })
    .sort({ assetKey: 1, date: 1 })
    .lean();

  const pivot = pivotRows(rows);
  const headers = ["Date", ...pivot.assets];
  const data = pivot.data.map((r: any) => {
    const obj: any = {};
    headers.forEach((h) => {
      obj[h] = r[h] ?? "";
    });
    return obj;
  });

  const ws = XLSX.utils.json_to_sheet(data);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Market Data");
  const binary = XLSX.write(wb, { bookType: "xlsx", type: "binary" });
  const buffer = Buffer.from(binary, "binary");

  res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
  res.setHeader("Content-Disposition", "attachment; filename=market-monitor.xlsx");
  res.end(buffer);
});
