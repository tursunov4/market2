import type { Metadata } from "next";
import Header from "../ui/Header";

export const metadata: Metadata = {
  title: "Methodology | Jahon bozor monitoringi",
  description:
    "Jahon bozorlaridagi narxlar va ko‘rsatkichlarni monitoring qilish platformasi uchun hisoblash metodologiyasi",
};

function FormulaCard({
  title,
  formula,
  description,
}: {
  title: string;
  formula: string;
  description: string;
}) {
  return (
    <div className="method-formula-card">
      <h3>{title}</h3>
      <div className="method-formula">{formula}</div>
      <p>{description}</p>
    </div>
  );
}

function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="method-section">
      <h2>{title}</h2>
      <div className="method-text">{children}</div>
    </section>
  );
}

export default function MethodologyPage() {
  return (
    <main className="method-page">
      <Header />
      <div className="method-container">
        <div className="method-hero">
          <div className="method-badge">Methodology</div>
          <h1 className="method-title">
            Jahon bozor monitoringi platformasi uchun hisoblash metodologiyasi
          </h1>
          <p className="method-lead">
            Ushbu sahifa platformada narxlar qanday yig‘ilishi, qanday saqlanishi
            va foizli o‘zgarishlar qanday hisoblanishini tushuntiradi.
          </p>
        </div>

        <Section title="1. Ma’lumot manbalari">
          <p>
            Hozirgi versiyada asosiy ma’lumot manbasi sifatida <strong>Yahoo Finance</strong> ishlatiladi.
            Ma’lumotlar rejalashtirilgan cron ishlar orqali yangilanadi va baza ichida aktiv kodi bilan bog‘lab saqlanadi.
          </p>
        </Section>

        <Section title="2. Ma’lumotlarni yig‘ish">
          <p>Har bir aktiv uchun quyidagi maydonlar saqlanadi:</p>
          <ul>
            <li><strong>assetKey</strong> — aktiv kodi</li>
            <li><strong>date</strong> — savdo sanasi</li>
            <li><strong>value</strong> — narx yoki indeks qiymati</li>
            <li><strong>source</strong> — ma’lumot manbasi</li>
            <li><strong>updatedAt</strong> — tizimga qachon yozilgani</li>
          </ul>
        </Section>

        <Section title="3. Asosiy formula">
          <div className="method-main-formula">Change (%) = ((P_current - P_base) / P_base) × 100</div>
          <ul>
            <li><strong>P_current</strong> — joriy qiymat</li>
            <li><strong>P_base</strong> — taqqoslash uchun olingan oldingi qiymat</li>
          </ul>
        </Section>

        <div className="method-formula-grid">
          <FormulaCard title="Kunlik o‘zgarish" formula="((P_t - P_(t-1)) / P_(t-1)) × 100" description="Oldingi savdo kuni bilan solishtirish" />
          <FormulaCard title="Haftalik o‘zgarish" formula="((P_t - P_(t-7)) / P_(t-7)) × 100" description="7 kun oldingi qiymat bilan taqqoslash" />
          <FormulaCard title="Oylik o‘zgarish" formula="((P_t - P_(t-30)) / P_(t-30)) × 100" description="30 kun oldingi qiymat bilan taqqoslash" />
          <FormulaCard title="YTD" formula="((P_t - P_Jan1) / P_Jan1) × 100" description="Yil boshidan beri o‘zgarish" />
          <FormulaCard title="Yillik o‘zgarish" formula="((P_t - P_(t-365)) / P_(t-365)) × 100" description="365 kun oldingi qiymat bilan taqqoslash" />
        </div>

        <Section title="4. Monitoring qilinadigan aktivlar">
          <div className="method-assets">
            <div className="method-asset-card">
              <h3>Metallar</h3>
              <ul><li>Gold</li><li>Silver</li><li>Copper</li></ul>
            </div>
            <div className="method-asset-card">
              <h3>Energiya</h3>
              <ul><li>Brent Oil</li><li>WTI Oil</li><li>Natural Gas</li></ul>
            </div>
            <div className="method-asset-card">
              <h3>Qishloq xo‘jaligi</h3>
              <ul><li>Wheat</li><li>Sugar</li><li>Live Cattle</li></ul>
            </div>
            <div className="method-asset-card">
              <h3>Valyutalar va indekslar</h3>
              <ul><li>EUR/USD</li><li>USD/RUB</li><li>USD/CNY</li><li>USD/TRY</li><li>USD/KZT</li><li>DXY</li></ul>
            </div>
          </div>
        </Section>
      </div>
    </main>
  );
}
