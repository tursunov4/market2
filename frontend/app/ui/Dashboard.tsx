"use client";

import { useEffect, useMemo, useState, useCallback } from "react";
import {
  FaChartLine,
  FaFilter,
  FaFileCsv,
  FaFileExcel,
  FaOilCan,
  FaCoins,
  FaDollarSign,
  FaMoon,
  FaSun,
  FaGlobe,
  FaBook,
} from "react-icons/fa";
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

import type { Asset, KPI } from "./types";
import {
  exportCsvUrl,
  exportXlsxUrl,
  getAssets,
  getKpi,
  getTable,
  getTimeseries,
} from "./api";
import {
  initTheme,
  setTheme,
  getSavedTheme,
  getSavedLang,
  setLang,
} from "./theme";
import { t, type Lang } from "./i18n";
import Link from "next/link";

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Tooltip,
  Legend
);

type ExcelTableRow = {
  asset: string;
  date: string;
  price: number;
  source: string;
};
function pivotTable(rows: ExcelTableRow[]) {
  const dateSet = new Set<string>();
  const assetSet = new Set<string>();

  const map: Record<string, any> = {};

  rows.forEach((r) => {
    const date = r.date;
    const asset = r.asset;

    dateSet.add(date);
    assetSet.add(asset);

    if (!map[date]) map[date] = { date };

    map[date][asset] = r.price;
  });

  const dates = Array.from(dateSet).sort((a, b) => (a < b ? 1 : -1));
  const assets = Array.from(assetSet);

  const data = dates.map((d) => map[d]);

  return { data, assets };
}

function pct(v: number | null) {
  if (v === null || Number.isNaN(v)) return "—";
  const s = v >= 0 ? "+" : "";
  return `${s}${v.toFixed(2)}%`;
}

function clsLabel(lang: Lang, c: Asset["assetClass"]) {
  const map = {
    metals: t(lang, "metals"),
    energy: t(lang, "energy"),
    agri: t(lang, "agri"),
    fx: t(lang, "fx"),
    index: t(lang, "index"),
  } as const;
  return map[c];
}

function colorForKey(key: string) {
  let h = 0;
  for (let i = 0; i < key.length; i++) h = (h * 31 + key.charCodeAt(i)) >>> 0;
  const hue = h % 360;
  return {
    border: `hsl(${hue} 80% 55%)`,
    fill: `hsla(${hue} 80% 55% / 0.10)`,
  };
}

function formatDateInput(date: Date) {
  return date.toISOString().slice(0, 10);
}

function getDefaultDateRange() {
  const now = new Date();
  const end = formatDateInput(now);

  const startDate = new Date(now);
  startDate.setDate(startDate.getDate() - 480);
  const start = formatDateInput(startDate);

  return { start, end };
}

export default function Dashboard() {
  const defaultRange = useMemo(() => getDefaultDateRange(), []);

  const [assets, setAssets] = useState<Asset[]>([]);
  const [selected, setSelected] = useState<string[]>([]);
  const [assetClass, setAssetClass] = useState<Asset["assetClass"] | "all">(
    "all"
  );
  const [search, setSearch] = useState("");
  const [start, setStart] = useState<string>(defaultRange.start);
  const [end, setEnd] = useState<string>(defaultRange.end);
  const [metric, setMetric] = useState<
    "price" | "daily" | "weekly" | "monthly" | "ytd" | "yearly"
  >("price");
  const [kpis, setKpis] = useState<KPI[]>([]);
  const [table, setTable] = useState<ExcelTableRow[]>([]);
  const [chart, setChart] = useState<{
    labels: string[];
    series: Record<string, number[]>;
  }>({
    labels: [],
    series: {},
  });
  const [loading, setLoading] = useState(false);

  const [theme, setThemeState] = useState<"dark" | "light">("dark");
  const [lang, setLangState] = useState<Lang>("uz");

  useEffect(() => {
    initTheme();
    setThemeState(getSavedTheme());
    setLangState(getSavedLang());
  }, []);

  const ui = useCallback((key: string) => t(lang, key), [lang]);

  const filteredAssets = useMemo(() => {
    const byClass = assets.filter((a) =>
      assetClass === "all" ? true : a.assetClass === assetClass
    );

    const q = search.trim().toLowerCase();
    if (!q) return byClass;

    return byClass.filter((a) =>
      `${a.name} ${a.key}`.toLowerCase().includes(q)
    );
  }, [assets, assetClass, search]);

  const allVisibleKeys = useMemo(
    () => filteredAssets.map((a) => a.key),
    [filteredAssets]
  );

  const allSelectedVisible = useMemo(
    () =>
      allVisibleKeys.length > 0 &&
      allVisibleKeys.every((k) => selected.includes(k)),
    [allVisibleKeys, selected]
  );

  useEffect(() => {
    (async () => {
      const a = await getAssets();
      const list: Asset[] = a.assets ?? [];
      setAssets(list);

      setSelected((prev) => {
        if (prev.length) return prev;
        const def = list.find((x) => x.key === "WHEAT") ?? list[0];
        return def ? [def.key] : [];
      });

      const k = await getKpi();
      setKpis(k.kpis ?? []);
    })().catch(console.error);
  }, []);

  const apply = useCallback(async () => {
    if (!selected.length) {
      setTable([]);
      setChart({ labels: [], series: {} });
      return;
    }

    setLoading(true);
    try {
      const [t1, ts] = await Promise.all([
        getTable({ assetKeys: selected, start, end }),
        getTimeseries({ assetKeys: selected, start, end }),
      ]);

      setTable((t1.table ?? []) as ExcelTableRow[]);

      const rows = ts.rows ?? [];
      const map: Record<string, { date: string; value: number }[]> = {};

      for (const r of rows) {
        const d = new Date(r.date).toISOString().slice(0, 10);
        (map[r.assetKey] ||= []).push({ date: d, value: r.value });
      }

      const allDates = Array.from(
        new Set(
          Object.values(map)
            .flat()
            .map((x) => x.date)
        )
      ).sort();

      function addDaysIso(iso: string, days: number) {
        const dt = new Date(`${iso}T00:00:00Z`);
        dt.setUTCDate(dt.getUTCDate() + days);
        return dt.toISOString().slice(0, 10);
      }

      function startOfYearIso(iso: string) {
        const dt = new Date(`${iso}T00:00:00Z`);
        return new Date(Date.UTC(dt.getUTCFullYear(), 0, 1))
          .toISOString()
          .slice(0, 10);
      }

      function valueAtOrBefore(
        sortedDates: string[],
        byDate: Map<string, number>,
        iso: string
      ) {
        let lo = 0;
        let hi = sortedDates.length - 1;
        let ans = -1;

        while (lo <= hi) {
          const mid = (lo + hi) >> 1;
          const m = sortedDates[mid];

          if (m <= iso) {
            ans = mid;
            lo = mid + 1;
          } else {
            hi = mid - 1;
          }
        }

        if (ans < 0) return undefined;

        const v = byDate.get(sortedDates[ans]);
        return typeof v === "number" ? v : undefined;
      }

      const series: Record<string, number[]> = {};

      const lagFor = (m: typeof metric) => {
        if (m === "daily") return -1;
        if (m === "weekly") return -7;
        if (m === "monthly") return -30;
        if (m === "yearly") return -365;
        return 0;
      };

      for (const k of Object.keys(map)) {
        const byDate = new Map(map[k].map((x) => [x.date, x.value]));

        if (metric === "price") {
          series[k] = allDates.map((d) => byDate.get(d) ?? NaN);
          continue;
        }

        const lag = lagFor(metric);

        series[k] = allDates.map((d) => {
          const curr = valueAtOrBefore(allDates, byDate, d);
          if (curr === undefined) return NaN;

          const baseDate =
            metric === "ytd" ? startOfYearIso(d) : addDaysIso(d, lag);

          const base = valueAtOrBefore(allDates, byDate, baseDate);
          if (base === undefined || base === 0) return NaN;

          return ((curr - base) / base) * 100;
        });
      }

      setChart({ labels: allDates, series });
    } finally {
      setLoading(false);
    }
  }, [selected, start, end, metric]);

  useEffect(() => {
    if (!selected.length) return;

    const id = window.setTimeout(() => {
      apply().catch(console.error);
    }, 350);

    return () => window.clearTimeout(id);
  }, [apply, selected, start, end, metric]);

  const chartData = useMemo(() => {
    const keys = Object.keys(chart.series);

    return {
      labels: chart.labels,
      datasets: keys.map((k) => {
        const c = colorForKey(k);
        return {
          label: k,
          data: chart.series[k],
          spanGaps: true,
          borderColor: c.border,
          backgroundColor: c.fill,
          pointRadius: 0,
          borderWidth: 2,
          tension: 0.25,
          fill: true,
        };
      }),
    };
  }, [chart]);

  const legendItems = useMemo(() => {
    return (chartData.datasets ?? []).map((d: any) => ({
      label: d.label as string,
      color: d.borderColor as string,
    }));
  }, [chartData]);
  const pivot = useMemo(() => pivotTable(table), [table]);

  const toggleKey = useCallback((key: string) => {
    setSelected((prev) =>
      prev.includes(key) ? prev.filter((x) => x !== key) : [...prev, key]
    );
  }, []);

  const toggleSelectAllVisible = useCallback(() => {
    setSelected((prev) => {
      const set = new Set(prev);

      if (allSelectedVisible) {
        for (const k of allVisibleKeys) set.delete(k);
      } else {
        for (const k of allVisibleKeys) set.add(k);
      }

      return Array.from(set);
    });
  }, [allSelectedVisible, allVisibleKeys]);

  return (
    <div className="mm-app">
      <header className="mm-header">
        <div
          style={{
            display: "flex",
            gap: 12,
            alignItems: "center",
            minWidth: 0,
          }}
        >
          <div
            className="mm-badge"
            style={{ display: "flex", gap: 8, alignItems: "center" }}
          >
            <FaChartLine /> {ui("title")}
          </div>

          <div
            style={{
              color: "var(--muted)",
              fontSize: 12,
              whiteSpace: "nowrap",
              overflow: "hidden",
              textOverflow: "ellipsis",
            }}
          >
            {ui("subtitle")}
          </div>
        </div>

        <div className="mm-top-controls">
          <Link href="/methodology" className="mm-header-link">
            <FaBook />
            Methodology
          </Link>
          <div
            className="mm-top-chip"
            title={ui("language")}
            style={{ display: "flex", alignItems: "center", gap: 8 }}
          >
            <FaGlobe />
            <select
              className="mm-select mm-top-select"
              value={lang}
              onChange={(e) => {
                const v = e.target.value as Lang;
                setLangState(v);
                setLang(v);
              }}
            >
              <option value="uz">UZ</option>
              <option value="ru">RU</option>
              <option value="en">EN</option>
            </select>
          </div>

          <button
            className="mm-top-chip"
            onClick={() => {
              const next = theme === "dark" ? "light" : "dark";
              setThemeState(next);
              setTheme(next);
            }}
            title={theme === "dark" ? ui("light") : ui("dark")}
            style={{ display: "flex", alignItems: "center", gap: 8 }}
          >
            {theme === "dark" ? <FaSun /> : <FaMoon />}
            <span className="mm-top-chip-text">
              {theme === "dark" ? ui("light") : ui("dark")}
            </span>
          </button>
        </div>
      </header>

      <div className="mm-body">
        <aside className="mm-sidebar">
          <div className="mm-card mm-filter-card">
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: 10,
              }}
            >
              <div
                style={{
                  display: "flex",
                  gap: 8,
                  alignItems: "center",
                  color: "var(--muted)",
                }}
              >
                <FaFilter /> {ui("filters")}
              </div>

              <div style={{ color: "var(--muted)", fontSize: 12 }}>
                {ui("picked")}:{" "}
                <b style={{ color: "var(--text)" }}>{selected.length}</b>
              </div>
            </div>

            <label style={{ fontSize: 12, color: "var(--muted)" }}>
              {ui("assetClass")}
            </label>

            <select
              className="mm-select"
              value={assetClass}
              onChange={(e) => setAssetClass(e.target.value as any)}
              style={{ marginTop: 6 }}
            >
              <option value="all">{ui("all")}</option>
              <option value="metals">{ui("metals")}</option>
              <option value="energy">{ui("energy")}</option>
              <option value="agri">{ui("agri")}</option>
              <option value="fx">{ui("fx")}</option>
              <option value="index">{ui("index")}</option>
            </select>

            <div style={{ marginTop: 10 }}>
              <input
                className="mm-input"
                placeholder={ui("search")}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>

            <div className="mm-asset-box">
              <div className="mm-selectall">
                <input
                  type="checkbox"
                  checked={allSelectedVisible}
                  onChange={toggleSelectAllVisible}
                />
                <div style={{ fontWeight: 900, fontSize: 12 }}>
                  {ui("selectAll")}
                </div>
              </div>

              <div className="mm-asset-list">
                {filteredAssets.map((a) => {
                  const checked = selected.includes(a.key);

                  return (
                    <label
                      key={a.key}
                      className={
                        "mm-asset-item" + (checked ? " is-checked" : "")
                      }
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleKey(a.key)}
                      />
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div className="mm-asset-name">{a.name}</div>
                        <div className="mm-asset-meta">
                          {a.key} • {clsLabel(lang, a.assetClass)}
                        </div>
                      </div>
                    </label>
                  );
                })}
              </div>
            </div>

            <div className="mm-date-grid">
              <div>
                <label style={{ fontSize: 12, color: "var(--muted)" }}>
                  {ui("start")}
                </label>
                <input
                  className="mm-input"
                  type="date"
                  value={start}
                  onChange={(e) => setStart(e.target.value)}
                  style={{ marginTop: 6 }}
                />
              </div>

              <div>
                <label style={{ fontSize: 12, color: "var(--muted)" }}>
                  {ui("end")}
                </label>
                <input
                  className="mm-input"
                  type="date"
                  value={end}
                  onChange={(e) => setEnd(e.target.value)}
                  style={{ marginTop: 6 }}
                />
              </div>
            </div>
          </div>
        </aside>

        <main className="mm-main">
          <div className="mm-grid-kpi">
            {kpis.map((k) => (
              <div key={k.key} className="mm-card">
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    color: "var(--muted)",
                  }}
                >
                  <div
                    style={{
                      fontSize: 12,
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                      whiteSpace: "nowrap",
                    }}
                  >
                    {k.name}
                  </div>

                  {k.assetClass === "energy" ? (
                    <FaOilCan />
                  ) : k.assetClass === "metals" ? (
                    <FaCoins />
                  ) : (
                    <FaDollarSign />
                  )}
                </div>

                <div style={{ fontSize: 22, fontWeight: 950, marginTop: 8 }}>
                  {k.last.toFixed(3)}
                </div>

                <div
                  style={{
                    marginTop: 6,
                    fontWeight: 900,
                    color: (k.daily ?? 0) >= 0 ? "var(--good)" : "var(--bad)",
                  }}
                >
                  {pct(k.daily)}
                </div>
              </div>
            ))}
          </div>

          <div className="mm-card" style={{ marginTop: 14 }}>
            <div className="mm-chart-head">
              <div style={{ fontWeight: 950 }}>{ui("chartTitle")}</div>

              <div
                className="mm-metric-group"
                role="radiogroup"
                aria-label={ui("metric")}
              >
                {(
                  [
                    ["price", ui("metricPrice")],
                    ["daily", ui("metricDaily")],
                    ["weekly", ui("metricWeekly")],
                    ["monthly", ui("metricMonthly")],
                    ["ytd", ui("metricYtd")],
                    ["yearly", ui("metricYearly")],
                  ] as const
                ).map(([key, label]) => (
                  <label
                    key={key}
                    className={
                      "mm-metric-pill" + (metric === key ? " is-active" : "")
                    }
                  >
                    <input
                      type="radio"
                      name="metric"
                      value={key}
                      checked={metric === key}
                      onChange={() => setMetric(key)}
                    />
                    <span>{label}</span>
                  </label>
                ))}
              </div>
            </div>

            <div style={{ height: 340, position: "relative" }}>
              <Line
                data={chartData}
                options={{
                  responsive: true,
                  maintainAspectRatio: false,
                  plugins: { legend: { display: false } },
                  interaction: { mode: "index", intersect: false },
                  scales: {
                    x: {
                      grid: {
                        color: "rgba(120,120,120,0.12)",
                      },
                      ticks: { maxRotation: 0, autoSkip: true },
                    },
                    y: {
                      grid: {
                        color: "rgba(120,120,120,0.12)",
                      },
                      ticks: {
                        precision: 2,
                        callback: (v) =>
                          metric === "price" ? String(v) : `${v}%`,
                      },
                    },
                  },
                }}
              />

              {loading && (
                <div
                  style={{
                    position: "absolute",
                    inset: 0,
                    background: "rgba(255,255,255,0.35)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    borderRadius: 12,
                    fontWeight: 700,
                    color: "var(--text)",
                    backdropFilter: "blur(1px)",
                  }}
                >
                  Loading...
                </div>
              )}
            </div>

            {!!legendItems.length && (
              <div className="mm-legend" style={{ marginTop: 10 }}>
                {legendItems.map((it) => (
                  <span
                    key={it.label}
                    className="mm-legend-pill"
                    title={it.label}
                  >
                    <span
                      className="mm-legend-dot"
                      style={{ background: it.color }}
                    />
                    <span className="mm-legend-text">{it.label}</span>
                  </span>
                ))}
              </div>
            )}
          </div>

          <div className="mm-card" style={{ marginTop: 14 }}>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                gap: 12,
                marginBottom: 12,
                flexWrap: "wrap",
              }}
            >
              <div style={{ fontWeight: 950 }}>{ui("tableTitle")}</div>

              <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                <a
                  href={exportCsvUrl({ assetKeys: selected, start, end })}
                  className="mm-export-btn"
                >
                  <FaFileCsv />
                  <span>{ui("exportCsv")}</span>
                </a>

                <a
                  href={exportXlsxUrl({ assetKeys: selected, start, end })}
                  className="mm-export-btn"
                >
                  <FaFileExcel />
                  <span>{ui("exportXlsx")}</span>
                </a>
              </div>
            </div>

            <div className="mm-table-wrap mm-table-wrap-excel">
              <table className="mm-table mm-table-excel">
                <thead>
                  <tr>
                    <th>Date</th>

                    {pivot.assets.map((a) => (
                      <th key={a}>{a}</th>
                    ))}
                  </tr>
                </thead>

                <tbody>
                  {pivot.data.map((row: any, idx) => (
                    <tr key={idx}>
                      <td>{row.date}</td>

                      {pivot.assets.map((a) => (
                        <td key={a}>
                          {row[a] != null
                            ? typeof row[a] === "number"
                              ? row[a].toFixed(2)
                              : row[a]
                            : "-"}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
