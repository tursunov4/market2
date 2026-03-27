"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { FaBolt, FaCoins, FaSeedling, FaDollarSign, FaChartLine, FaArrowDown, FaArrowUp } from "react-icons/fa";
import Header from "./Header";
import { getOverview } from "./api";
import type { AssetClass, OverviewRow } from "./types";
import { getSavedLang, initTheme } from "./theme";
import { type Lang, t } from "./i18n";

const order: AssetClass[] = ["metals", "energy", "agri", "fx", "index"];

function fmt(v: number | null, digits = 3) {
  if (v === null || Number.isNaN(v)) return "—";
  return v.toFixed(digits);
}

function pct(v: number | null) {
  if (v === null || Number.isNaN(v)) return "—";
  return `${v >= 0 ? "+" : ""}${v.toFixed(2)}%`;
}

function changeCell(v: number | null) {
  if (v === null || Number.isNaN(v)) return <span>—</span>;
  const up = v > 0;
  const down = v < 0;
  return (
    <span className={`mm-delta-inline ${up ? "is-up" : down ? "is-down" : "is-flat"}`}>
      {up ? <FaArrowUp /> : down ? <FaArrowDown /> : null}
      {fmt(Math.abs(v))}
    </span>
  );
}

function heatClass(v: number | null) {
  if (v === null || Number.isNaN(v) || v === 0) return "mm-heat mm-heat-neutral";
  return v > 0 ? "mm-heat mm-heat-pos" : "mm-heat mm-heat-neg";
}

function sectionMeta(assetClass: AssetClass, lang: Lang) {
  return {
    metals: { title: t(lang, "metals"), icon: <FaCoins /> },
    energy: { title: t(lang, "energy"), icon: <FaBolt /> },
    agri: { title: t(lang, "agri"), icon: <FaSeedling /> },
    fx: { title: t(lang, "fx"), icon: <FaDollarSign /> },
    index: { title: t(lang, "index"), icon: <FaChartLine /> },
  }[assetClass];
}

function OverviewTable({ assetClass, lang, rows }: { assetClass: AssetClass; lang: Lang; rows: OverviewRow[] }) {
  const meta = sectionMeta(assetClass, lang);

  return (
    <section className="mm-section-block">
      <div className="mm-section-title">
        <span className="mm-section-icon">{meta.icon}</span>
        <h2>{meta.title}</h2>
      </div>

      <div className="mm-table-wrap mm-table-wrap-main">
        <table className="mm-market-table mm-market-table-heat">
          <thead>
            <tr>
              <th>{meta.title}</th>
              <th>{t(lang, "colPrice")}</th>
              <th>{t(lang, "colDay")}</th>
              <th>{t(lang, "colPercent")}</th>
              <th>{t(lang, "colWeekly")}</th>
              <th>{t(lang, "colMonthly")}</th>
              <th>{t(lang, "colYtd")}</th>
              <th>{t(lang, "colYearly")}</th>
              <th>{t(lang, "colDate")}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.key}>
                <td>
                  <Link href={`/assets/${row.key}`} className="mm-asset-link-cell">
                    <div className="mm-table-asset-name">{row.name}</div>
                    <div className="mm-table-asset-unit">{row.unit || row.key}</div>
                  </Link>
                </td>
                <td>{fmt(row.price)}</td>
                <td>{changeCell(row.dayChange)}</td>
                <td className={heatClass(row.dayChangePct)}>{pct(row.dayChangePct)}</td>
                <td className={heatClass(row.weekly)}>{pct(row.weekly)}</td>
                <td className={heatClass(row.monthly)}>{pct(row.monthly)}</td>
                <td className={heatClass(row.ytd)}>{pct(row.ytd)}</td>
                <td className={heatClass(row.yoy)}>{pct(row.yoy)}</td>
                <td>{row.displayDate || row.date}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

export default function HomePage() {
  const [rows, setRows] = useState<OverviewRow[]>([]);
  const [lang, setLang] = useState<Lang>("uz");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    initTheme();
    setLang(getSavedLang());
    getOverview()
      .then((data) => setRows(data.rows ?? []))
      .finally(() => setLoading(false));
  }, []);

  const groups = useMemo(() => {
    return order.map((assetClass) => ({
      assetClass,
      rows: rows.filter((row) => row.assetClass === assetClass),
    }));
  }, [rows]);

  return (
    <div className="mm-page-shell">
      <Header />
      <main className="mm-page-main mm-home-main">
        {loading ? <div className="mm-card mm-loading-card">{t(lang, "loading")}</div> : null}
        {groups.map((group) =>
          group.rows.length ? (
            <OverviewTable key={group.assetClass} assetClass={group.assetClass} lang={lang} rows={group.rows} />
          ) : null
        )}
      </main>
    </div>
  );
}
