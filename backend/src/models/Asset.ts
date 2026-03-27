import mongoose, { Schema } from "mongoose";

export type AssetClass = "metals" | "energy" | "agri" | "fx" | "index";

export interface AssetDoc {
  provider?: "demo" | "yahoo";
  yahooSymbol?: string;

  key: string;
  name: string;
  assetClass: AssetClass;
  unit?: string;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const AssetSchema = new Schema<AssetDoc>(
  {
    key: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true },
    assetClass: { type: String, required: true, index: true },
    unit: { type: String, default: "USD" },
    provider: { type: String, default: "demo", index: true },
    yahooSymbol: { type: String, default: null },
    isActive: { type: Boolean, default: true, index: true },
  },
  { timestamps: true }
);

export const Asset = mongoose.model<AssetDoc>("Asset", AssetSchema);
