import mongoose from "mongoose";

const routeSchema = new mongoose.Schema({
  sourceHub: { type: mongoose.Schema.Types.ObjectId, ref: "Hub", required: true, index: true },
  destinationHub: { type: mongoose.Schema.Types.ObjectId, ref: "Hub", required: true, index: true },
  distance: { type: Number, required: true, min: 0 },
  travelTime: { type: Number, required: true, min: 0 },
  fuelCost: { type: Number, required: true, min: 0 },
  trafficMultiplier: { type: Number, default: 1, min: 0.1 },
  isBlocked: { type: Boolean, default: false, index: true },
  isActive: { type: Boolean, default: true }
}, { timestamps: true });

routeSchema.index({ sourceHub: 1, destinationHub: 1 }, { unique: true });
routeSchema.index({ isBlocked: 1, isActive: 1, travelTime: 1 });
export default mongoose.model("Route", routeSchema);
