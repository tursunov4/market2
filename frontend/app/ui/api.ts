const base = process.env.NEXT_PUBLIC_API_BASE || "http://localhost:4000";

function qsFrom(params: Record<string, string | undefined>) {
  const qs = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v) qs.set(k, v);
  }
  return qs.toString();
}

export async function getAssets() {
  const r = await fetch(`${base}/api/assets`, { cache: "no-store" });
  if (!r.ok) throw new Error("assets fetch failed");
  return r.json();
}

export async function getAsset(key: string) {
  const r = await fetch(`${base}/api/assets/${encodeURIComponent(key)}`, {
    cache: "no-store",
  });
  if (!r.ok) throw new Error("asset fetch failed");
  return r.json();
}

export async function getOverview() {
  const r = await fetch(`${base}/api/data/overview`, { cache: "no-store" });
  if (!r.ok) throw new Error("overview fetch failed");
  return r.json();
}

export async function getTable(params: { assetKeys?: string[]; start?: string; end?: string }) {
  const q = qsFrom({
    assetKeys: params.assetKeys?.join(","),
    start: params.start,
    end: params.end,
  });
  const r = await fetch(`${base}/api/data/table?${q}`, { cache: "no-store" });
  if (!r.ok) throw new Error("table fetch failed");
  return r.json();
}

export async function getTimeseries(params: { assetKeys?: string[]; start?: string; end?: string }) {
  const q = qsFrom({
    assetKeys: params.assetKeys?.join(","),
    start: params.start,
    end: params.end,
  });
  const r = await fetch(`${base}/api/data/timeseries?${q}`, { cache: "no-store" });
  if (!r.ok) throw new Error("timeseries fetch failed");
  return r.json();
}

export function exportCsvUrl(params: { assetKeys?: string[]; start?: string; end?: string }) {
  return `${base}/api/data/export.csv?${qsFrom({
    assetKeys: params.assetKeys?.join(","),
    start: params.start,
    end: params.end,
  })}`;
}

export function exportXlsxUrl(params: { assetKeys?: string[]; start?: string; end?: string }) {
  return `${base}/api/data/export.xlsx?${qsFrom({
    assetKeys: params.assetKeys?.join(","),
    start: params.start,
    end: params.end,
  })}`;
}
