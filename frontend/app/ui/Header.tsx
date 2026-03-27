"use client";

import Link from "next/link";
import { FaBook, FaChartLine, FaGlobe, FaMoon, FaSun } from "react-icons/fa";
import { useEffect, useState } from "react";
import type { Lang } from "./i18n";
import { t } from "./i18n";
import { getSavedLang, getSavedTheme, initTheme, setLang, setTheme } from "./theme";

export default function Header() {
  const [theme, setThemeState] = useState<"dark" | "light">("dark");
  const [lang, setLangState] = useState<Lang>("uz");

  useEffect(() => {
    initTheme();
    setThemeState(getSavedTheme());
    setLangState(getSavedLang());
  }, []);

  return (
    <header className="mm-header">
      <div className="mm-header-left">
        <Link href="/" className="mm-badge mm-logo-link">
          <FaChartLine />
          <span>{t(lang, "title")}</span>
        </Link>
        <div className="mm-subtitle">{t(lang, "subtitle")}</div>
      </div>

      <div className="mm-top-controls">
        <Link href="/methodology" className="mm-header-link">
          <FaBook />
          {t(lang, "methodology")}
        </Link>

        <div className="mm-top-chip">
          <FaGlobe />
          <select
            className="mm-select mm-top-select"
            value={lang}
            onChange={(e) => {
              const next = e.target.value as Lang;
              setLangState(next);
              setLang(next);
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
        >
          {theme === "dark" ? <FaSun /> : <FaMoon />}
          <span>{theme === "dark" ? t(lang, "light") : t(lang, "dark")}</span>
        </button>
      </div>
    </header>
  );
}
