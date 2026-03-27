export type AssetClass = "metals" | "energy" | "agri" | "fx" | "index";

export type Asset = {
  _id?: string;
  key: string;
  name: string;
  assetClass: AssetClass;
  unit?: string;
  provider?: string;
  yahooSymbol?: string;
  isActive?: boolean;
};

export type OverviewRow = {
  key: string;
  name: string;
  assetClass: AssetClass;
  unit?: string;
  price: number;
  dayChange: number | null;
  dayChangePct: number | null;
  weekly: number | null;
  monthly: number | null;
  ytd: number | null;
  yoy: number | null;
  date: string;
  displayDate?: string;
  updatedAt?: string | null;
};

export type TimeSeriesRow = {
  assetKey: string;
  date: string;
  value: number;
  source: string;
};
