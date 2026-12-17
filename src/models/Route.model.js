import mongoose from "mongoose";
const routeSchema = new mongoose.Schema({
  sourceHub: { type: mongoose.Schema.Types.ObjectId, ref: "Hub", required: true, index: true },
  destinationHub: { type: mongoose.Schema.Types.ObjectId, ref: "Hub", required: true, index: true },
  distance: { type: Number, required: true, min: 0, max: 10000000 },
  travelTime: { type: Number, required: true, min: 0, max: 10000000 },
  fuelCost: { type: Number, required: true, min: 0, max: 1000000000 },
  trafficMultiplier: { type: Number, default: 1, min: 0.1, max: 20 },
  effectiveTravelTime: { type: Number, min: 0, default: 0, index: true },
  isBlocked: { type: Boolean, default: false, index: true },
  isActive: { type: Boolean, default: true, index: true }
}, { timestamps: true });
routeSchema.pre("validate", function(next) {
  if (this.sourceHub && this.destinationHub && String(this.sourceHub) === String(this.destinationHub)) this.invalidate("destinationHub", "A route cannot connect a hub to itself");
  if (Number.isFinite(this.travelTime) && Number.isFinite(this.trafficMultiplier)) this.effectiveTravelTime = this.travelTime * this.trafficMultiplier;
  next();
});
routeSchema.index({ sourceHub: 1, destinationHub: 1 }, { unique: true });
routeSchema.index({ isActive: 1, isBlocked: 1, effectiveTravelTime: 1, _id: 1 });
routeSchema.index({ updatedAt: -1 });
export default mongoose.model("Route", routeSchema);
