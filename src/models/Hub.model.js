import mongoose from "mongoose";
const hubSchema = new mongoose.Schema({
  code: { type: String, required: true, unique: true, trim: true, uppercase: true, maxlength: 20 },
  name: { type: String, required: true, trim: true, minlength: 2, maxlength: 120 },
  city: { type: String, required: true, trim: true, maxlength: 100, index: true },
  location: {
    type: { type: String, enum: ["Point"], default: "Point", required: true },
    coordinates: { type: [Number], required: true, validate: {
      validator: v => Array.isArray(v) && v.length === 2 && v.every(Number.isFinite) && v[0] >= -180 && v[0] <= 180 && v[1] >= -90 && v[1] <= 90,
      message: "coordinates must be [longitude, latitude] within geographic bounds"
    } }
  },
  isActive: { type: Boolean, default: true, index: true }
}, { timestamps: true });
hubSchema.index({ location: "2dsphere" });
hubSchema.index({ isActive: 1, city: 1 });
export default mongoose.model("Hub", hubSchema);
