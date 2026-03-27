export interface ProviderQuote {
  assetKey: string;
  date: Date;
  value: number;
  source: string;
}

export interface MarketProvider {
  name: string;
  fetchDailyQuotes(assetKeys: string[], date: Date): Promise<ProviderQuote[]>;
}
