import mongoose from "mongoose";

const deliverySchema = new mongoose.Schema({
  reference: { type: String, required: true, unique: true, index: true },
  sourceHub: { type: mongoose.Schema.Types.ObjectId, ref: "Hub", required: true },
  destinationHub: { type: mongoose.Schema.Types.ObjectId, ref: "Hub", required: true },
  assignedPath: [{ type: mongoose.Schema.Types.ObjectId, ref: "Hub" }],
  totalCost: { type: Number, default: null },
  graphVersion: { type: Number, default: 0 },
  status: { type: String, enum: ["PENDING", "ASSIGNED", "IN_TRANSIT", "DELIVERED", "CANCELLED"], default: "PENDING", index: true }
}, { timestamps: true });

deliverySchema.index({ status: 1, updatedAt: 1 });
export default mongoose.model("Delivery", deliverySchema);
