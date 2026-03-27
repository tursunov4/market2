import { z } from "zod";

export type YahooPoint = {
  date: Date;
  value: number;
  source: "yahoo";
};

export async function yahooDailyHistory(
  symbol: string,
  daysOrFrom: number | Date = 60,
  to?: Date,
): Promise<YahooPoint[]> {
  const safeDays =
    typeof daysOrFrom === "number"
      ? Math.max(1, Math.min(3650, Math.floor(daysOrFrom || 60)))
      : Math.max(
          1,
          Math.min(
            3650,
            Math.ceil(((to ?? new Date()).getTime() - daysOrFrom.getTime()) / 86400_000),
          ),
        );

  const url = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURI(
    symbol,
  )}?interval=1d&range=${safeDays}d`;

  const resp = await fetch(url, {
    headers: {
     
      "User-Agent":
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36",
      Accept: "application/json,text/plain,*/*",
      Referer: "https://finance.yahoo.com/",
      "Accept-Language": "en-US,en;q=0.9",
    },
  });
  if (!resp.ok) {
    const text = await resp.text().catch(() => "");
    throw new Error(`Yahoo chart request failed (${resp.status}): ${text.slice(0, 200)}`);
  }

  const json = await resp.json();

  const Parsed = z.object({
    chart: z.object({
      result: z
        .array(
          z.object({
            timestamp: z.array(z.number()).optional(),
            indicators: z.object({
              quote: z
                .array(
                  z.object({
                    close: z.array(z.number().nullable()).optional(),
                  }),
                )
                .optional(),
            }),
          }),
        )
        .nullable(),
      error: z.any().nullable(),
    }),
  });

  const data = Parsed.parse(json);
  if (data.chart.error) {
    throw new Error(
      `Yahoo chart error: ${JSON.stringify(data.chart.error).slice(0, 200)}`,
    );
  }
  if (!data.chart.result || !data.chart.result[0]) return [];

  const r0 = data.chart.result[0];
  const ts = r0.timestamp ?? [];
  const close = r0.indicators.quote?.[0]?.close ?? [];

  const out: YahooPoint[] = [];
  for (let i = 0; i < ts.length; i++) {
    const c = close[i];
    if (typeof c !== "number" || !Number.isFinite(c)) continue;
    const d = new Date(ts[i] * 1000);
    const dayUTC = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
    out.push({ date: dayUTC, value: c, source: "yahoo" });
  }

  out.sort((a, b) => a.date.getTime() - b.date.getTime());
  return out;
}
