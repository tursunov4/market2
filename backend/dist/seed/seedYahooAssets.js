import { Asset } from "../models/Asset.js";
export async function seedYahooAssetsIfEmpty() {
    const count = await Asset.countDocuments({});
    if (count > 0)
        return;
    const assets = [
        { key: "GOLD", name: "Gold (Futures)", assetClass: "metals", unit: "USD", provider: "yahoo", yahooSymbol: "GC=F", isActive: true },
        { key: "SILVER", name: "Silver (Futures)", assetClass: "metals", unit: "USD", provider: "yahoo", yahooSymbol: "SI=F", isActive: true },
        { key: "COPPER", name: "Copper (COMEX Futures)", assetClass: "metals", unit: "USD", provider: "yahoo", yahooSymbol: "HG=F", isActive: true },
        { key: "BRENT", name: "Brent Oil (Futures)", assetClass: "energy", unit: "USD", provider: "yahoo", yahooSymbol: "BZ=F", isActive: true },
        { key: "WTI", name: "WTI Oil (Futures)", assetClass: "energy", unit: "USD", provider: "yahoo", yahooSymbol: "CL=F", isActive: true },
        { key: "NATGAS", name: "Natural Gas (Futures)", assetClass: "energy", unit: "USD", provider: "yahoo", yahooSymbol: "NG=F", isActive: true },
        { key: "WHEAT", name: "Wheat (Futures)", assetClass: "agri", unit: "USD", provider: "yahoo", yahooSymbol: "ZW=F", isActive: true },
        { key: "SUGAR", name: "Sugar (Futures)", assetClass: "agri", unit: "USD", provider: "yahoo", yahooSymbol: "SB=F", isActive: true },
        { key: "CATTLE", name: "Live Cattle (Futures)", assetClass: "agri", unit: "USD", provider: "yahoo", yahooSymbol: "LE=F", isActive: true },
        { key: "USDRUB", name: "USD/RUB", assetClass: "fx", unit: "RUB", provider: "yahoo", yahooSymbol: "USDRUB=X", isActive: true },
        { key: "EURUSD", name: "EUR/USD", assetClass: "fx", unit: "USD", provider: "yahoo", yahooSymbol: "EURUSD=X", isActive: true },
        { key: "USDCNY", name: "USD/CNY", assetClass: "fx", unit: "CNY", provider: "yahoo", yahooSymbol: "USDCNY=X", isActive: true },
        { key: "USDTRY", name: "USD/TRY", assetClass: "fx", unit: "TRY", provider: "yahoo", yahooSymbol: "USDTRY=X", isActive: true },
        { key: "USDKZT", name: "USD/KZT", assetClass: "fx", unit: "KZT", provider: "yahoo", yahooSymbol: "USDKZT=X", isActive: true },
        { key: "DXY", name: "Dollar Index (DXY)", assetClass: "index", unit: "USD", provider: "yahoo", yahooSymbol: "DX-Y.NYB", isActive: true },
    ];
    await Asset.insertMany(assets);
    console.log(`✅ Seeded ${assets.length} Yahoo assets`);
}
