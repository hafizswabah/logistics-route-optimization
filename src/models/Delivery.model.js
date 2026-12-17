import mongoose from "mongoose";
const deliverySchema = new mongoose.Schema({
  reference: { type: String, required: true, unique: true, trim: true, maxlength: 64 },
  sourceHub: { type: mongoose.Schema.Types.ObjectId, ref: "Hub", required: true, index: true },
  destinationHub: { type: mongoose.Schema.Types.ObjectId, ref: "Hub", required: true, index: true },
  assignedPath: [{ type: mongoose.Schema.Types.ObjectId, ref: "Hub" }],
  totalCost: { type: Number, default: null, min: 0 },
  graphVersion: { type: Number, default: 0, min: 0 },
  status: { type: String, enum: ["PENDING", "ASSIGNED", "IN_TRANSIT", "DELIVERED", "CANCELLED"], default: "PENDING", index: true }
}, { timestamps: true });
deliverySchema.pre("validate", function(next) {
  if (this.sourceHub && this.destinationHub && String(this.sourceHub) === String(this.destinationHub)) this.invalidate("destinationHub", "Delivery destination must differ from source");
  if (this.totalCost !== null && !Number.isFinite(this.totalCost)) this.invalidate("totalCost", "totalCost must be finite");
  next();
});
deliverySchema.index({ status: 1, updatedAt: 1, _id: 1 });
deliverySchema.index({ graphVersion: 1, status: 1 });
export default mongoose.model("Delivery", deliverySchema);
