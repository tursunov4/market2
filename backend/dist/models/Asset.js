import mongoose, { Schema } from "mongoose";
const AssetSchema = new Schema({
    key: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true },
    assetClass: { type: String, required: true, index: true },
    unit: { type: String, default: "USD" },
    provider: { type: String, default: "demo", index: true },
    yahooSymbol: { type: String, default: null },
    isActive: { type: Boolean, default: true, index: true },
}, { timestamps: true });
export const Asset = mongoose.model("Asset", AssetSchema);
