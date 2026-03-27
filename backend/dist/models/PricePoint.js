import mongoose, { Schema } from "mongoose";
const PricePointSchema = new Schema({
    assetKey: { type: String, required: true, index: true },
    date: { type: Date, required: true, index: true },
    value: { type: Number, required: true },
    source: { type: String, required: true },
}, { timestamps: true });
PricePointSchema.index({ assetKey: 1, date: 1 }, { unique: true });
export const PricePoint = mongoose.model("PricePoint", PricePointSchema);
