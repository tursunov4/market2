"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Line } from "react-chartjs-2";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Tooltip,
  Legend,
} from "chart.js";
import Header from "./Header";
import { exportCsvUrl, exportXlsxUrl, getAsset, getTable, getTimeseries } from "./api";
import type { Asset, TimeSeriesRow } from "./types";
import { FaArrowLeft, FaFileCsv, FaFileExcel } from "react-icons/fa";
import { getSavedLang } from "./theme";
import { Lang, t } from "./i18n";

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Tooltip, Legend);

type Metric = "price" | "daily" | "weekly" | "monthly" | "ytd" | "yearly";

type TableRow = {
  asset: string;
  date: string;
  displayDate?: string;
  price: number;
  source: string;
};

function formatDateInput(date: Date) {
  return date.toISOString().slice(0, 10);
}

function getDefaultDateRange() {
  const now = new Date();
  const end = formatDateInput(now);
  const startDate = new Date(now);
  startDate.setDate(startDate.getDate() - 480);
  return { start: formatDateInput(startDate), end };
}

function valueAtOrBefore(sortedDates: string[], byDate: Map<string, number>, iso: string) {
  let lo = 0;
  let hi = sortedDates.length - 1;
  let ans = -1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (sortedDates[mid] <= iso) {
      ans = mid;
      lo = mid + 1;
    } else {
      hi = mid - 1;
    }
  }
  if (ans < 0) return undefined;
  return byDate.get(sortedDates[ans]);
}

function addDaysIso(iso: string, days: number) {
  const dt = new Date(`${iso}T00:00:00Z`);
  dt.setUTCDate(dt.getUTCDate() + days);
  return dt.toISOString().slice(0, 10);
}

function startOfYearIso(iso: string) {
  const dt = new Date(`${iso}T00:00:00Z`);
  return new Date(Date.UTC(dt.getUTCFullYear(), 0, 1)).toISOString().slice(0, 10);
}

function pct(curr: number, prev?: number) {
  if (prev === undefined || prev === 0) return null;
  return ((curr - prev) / prev) * 100;
}


function formatChartTick(value: string, totalPoints: number) {
  const d = new Date(`${value}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return value;
  const y = d.getUTCFullYear();
  const m = `${d.getUTCMonth() + 1}`.padStart(2, "0");
  const day = `${d.getUTCDate()}`.padStart(2, "0");
  if (totalPoints <= 45) return `${day}.${m}.${y}`;
  if (totalPoints <= 180) return `${day}.${m}`;
  return `${m}.${y}`;
}

function fmt(v: number | null, digits = 3) {
  if (v === null || Number.isNaN(v)) return "—";
  return v.toFixed(digits);
}

export default function AssetDetailPage({ assetKey }: { assetKey: string }) {
  const range = useMemo(() => getDefaultDateRange(), []);
  const [asset, setAsset] = useState<Asset | null>(null);
  const [lang, setLang] = useState<Lang>("uz");
  const [start, setStart] = useState(range.start);
  const [end, setEnd] = useState(range.end);
  const [metric, setMetric] = useState<Metric>("price");
  const [seriesRows, setSeriesRows] = useState<TimeSeriesRow[]>([]);
  const [tableRows, setTableRows] = useState<TableRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLang(getSavedLang());
    getAsset(assetKey).then((data) => setAsset(data.asset ?? null)).catch(console.error);
  }, [assetKey]);

  useEffect(() => {
    setLoading(true);
    Promise.all([
      getTimeseries({ assetKeys: [assetKey], start, end }),
      getTable({ assetKeys: [assetKey], start, end }),
    ])
      .then(([ts, table]) => {
        setSeriesRows(ts.rows ?? []);
        setTableRows(table.table ?? []);
      })
      .finally(() => setLoading(false));
  }, [assetKey, start, end]);

  const computed = useMemo(() => {
    const normalized = [...seriesRows]
      .map((r) => ({ ...r, date: new Date(r.date).toISOString().slice(0, 10) }))
      .sort((a, b) => a.date.localeCompare(b.date));

    const byDate = new Map(normalized.map((r) => [r.date, r.value]));
    const dates = normalized.map((r) => r.date);

    const values = dates.map((date) => {
      const current = byDate.get(date)!;
      if (metric === "price") return current;
      let prev: number | undefined;
      if (metric === "daily") prev = valueAtOrBefore(dates, byDate, addDaysIso(date, -1));
      if (metric === "weekly") prev = valueAtOrBefore(dates, byDate, addDaysIso(date, -7));
      if (metric === "monthly") prev = valueAtOrBefore(dates, byDate, addDaysIso(date, -30));
      if (metric === "yearly") prev = valueAtOrBefore(dates, byDate, addDaysIso(date, -365));
      if (metric === "ytd") prev = valueAtOrBefore(dates, byDate, startOfYearIso(date));
      const changed = pct(current, prev);
      return changed ?? NaN;
    });

    return { labels: dates, values };
  }, [seriesRows, metric]);

  const chartData = useMemo(
    () => ({
      labels: computed.labels,
      datasets: [
        {
          label: asset?.key ?? assetKey,
          data: computed.values,
          borderColor: "hsl(170 75% 52%)",
          backgroundColor: "hsla(170 75% 52% / 0.15)",
          tension: 0.25,
          pointRadius: 0,
          borderWidth: 2,
          fill: true,
        },
      ],
    }),
    [computed, asset?.key, assetKey]
  );

  const metricButtons: Array<[Metric, string]> = [
    ["price", t(lang, "metricPrice")],
    ["daily", t(lang, "metricDaily")],
    ["weekly", t(lang, "metricWeekly")],
    ["monthly", t(lang, "metricMonthly")],
    ["ytd", t(lang, "metricYtd")],
    ["yearly", t(lang, "metricYearly")],
  ];

  return (
    <div className="mm-page-shell">
      <Header />
      <main className="mm-page-main">
        <div className="mm-detail-topline">
          <Link href="/" className="mm-back-link">
            <FaArrowLeft /> {t(lang, "back")}
          </Link>
        </div>

        <section className="mm-card mm-detail-card">
          <div className="mm-detail-head">
            <div>
              <h1 className="mm-detail-title">{asset?.name ?? assetKey}</h1>
              <div className="mm-detail-sub">{asset?.key} {asset?.unit ? `• ${asset.unit}` : ""}</div>
            </div>
          </div>

          <div className="mm-detail-filters">
            <div className="mm-date-pair">
              <div>
                <label className="mm-label">{t(lang, "start")}</label>
                <input className="mm-input" type="date" value={start} onChange={(e) => setStart(e.target.value)} />
              </div>
              <div>
                <label className="mm-label">{t(lang, "end")}</label>
                <input className="mm-input" type="date" value={end} onChange={(e) => setEnd(e.target.value)} />
              </div>
            </div>

            <div className="mm-metric-group">
              {metricButtons.map(([key, label]) => (
                <button
                  key={key}
                  className={`mm-metric-pill ${metric === key ? "is-active" : ""}`}
                  onClick={() => setMetric(key)}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="mm-chart-panel">
            {loading ? (
              <div className="mm-chart-loading">{t(lang, "loading")}</div>
            ) : (
              <Line
                data={chartData}
                options={{
                  responsive: true,
                  maintainAspectRatio: false,
                  interaction: { mode: "index", intersect: false },
                  plugins: { legend: { display: false } },
                  scales: {
                    x: {
                      grid: { color: "rgba(255,255,255,0.06)" },
                      ticks: {
                        autoSkip: true,
                        maxTicksLimit: computed.labels.length <= 45 ? 12 : computed.labels.length <= 180 ? 10 : 8,
                        callback: (_, index) => formatChartTick(computed.labels[index] ?? "", computed.labels.length),
                      },
                    },
                    y: {
                      grid: { color: "rgba(255,255,255,0.06)" },
                      ticks: {
                        callback: (value) => metric === "price" ? String(value) : `${value}%`,
                      },
                    },
                  },
                }}
              />
            )}
          </div>
        </section>

        <section className="mm-section-block">
          <div className="mm-detail-table-head">
            <div className="mm-section-title mm-detail-table-title">
              <h2>{t(lang, "detailHistory")}</h2>
            </div>
            <div className="mm-export-row">
              <a className="mm-btn" href={exportCsvUrl({ assetKeys: [assetKey], start, end })}>
                <FaFileCsv /> {t(lang, "exportCsv")}
              </a>
              <a className="mm-btn" href={exportXlsxUrl({ assetKeys: [assetKey], start, end })}>
                <FaFileExcel /> {t(lang, "exportXlsx")}
              </a>
            </div>
          </div>

          <div className="mm-table-wrap mm-detail-table-wrap">
            <table className="mm-market-table mm-market-table-detail">
              <thead>
                <tr>
                  <th>{t(lang, "colDate")}</th>
                  <th>{asset?.key ?? assetKey}</th>
                </tr>
              </thead>
              <tbody>
                {tableRows.map((row, idx) => (
                  <tr key={`${row.date}-${idx}`}>
                    <td>{row.displayDate || row.date}</td>
                    <td>{fmt(row.price, 2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </main>
    </div>
  );
}
