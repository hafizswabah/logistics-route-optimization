import Delivery from "../models/Delivery.model.js";
export const deliveryRepository = {
  create: data => Delivery.create(data),
  findPending: (limit = 500) => Delivery.find({ status: "PENDING" }).select("_id sourceHub destinationHub").sort({ _id: 1 }).limit(limit).lean(),
  findPendingAfter: (afterId, limit = 500) => Delivery.find({ status: "PENDING", _id: { $gt: afterId } }).select("_id sourceHub destinationHub").sort({ _id: 1 }).limit(limit).lean(),
  updateAssignment: (id, expectedStatus, data) => Delivery.findOneAndUpdate({ _id: id, status: expectedStatus }, { $set: data }, { new: true, runValidators: true }),
  transition: (id, currentStatus, nextStatus) => Delivery.findOneAndUpdate({ _id: id, status: currentStatus }, { $set: { status: nextStatus } }, { new: true, runValidators: true })
};
