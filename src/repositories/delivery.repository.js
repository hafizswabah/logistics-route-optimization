import Delivery from "../models/Delivery.model.js";
export const deliveryRepository = {
  create: data => Delivery.create(data),
  findPending: () => Delivery.find({ status: "PENDING" }).select("_id sourceHub destinationHub").lean(),
  updateAssignment: (id, data) => Delivery.findOneAndUpdate({ _id: id, status: "PENDING" }, { $set: data, $setOnInsert: {} }, { new: true })
};
