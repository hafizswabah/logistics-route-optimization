import mongoose from "mongoose";

const hubSchema = new mongoose.Schema({
  code: { type: String, required: true, unique: true, trim: true, uppercase: true },
  name: { type: String, required: true, trim: true },
  city: { type: String, required: true, index: true },
  location: {
    type: { type: String, enum: ["Point"], default: "Point" },
    coordinates: { type: [Number], required: true }
  },
  isActive: { type: Boolean, default: true }
}, { timestamps: true });

hubSchema.index({ location: "2dsphere" });
export default mongoose.model("Hub", hubSchema);
