import mongoose, { Schema } from "mongoose";

export interface PricePointDoc {
  assetKey: string;
  date: Date;
  value: number;
  source: string;
  createdAt: Date;
  updatedAt: Date;
}

const PricePointSchema = new Schema<PricePointDoc>(
  {
    assetKey: { type: String, required: true, index: true },
    date: { type: Date, required: true, index: true },
    value: { type: Number, required: true },
    source: { type: String, required: true },
  },
  { timestamps: true }
);

PricePointSchema.index({ assetKey: 1, date: 1 }, { unique: true });

export const PricePoint = mongoose.model<PricePointDoc>("PricePoint", PricePointSchema);
