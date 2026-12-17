import Hub from "../models/Hub.model.js";
export const hubRepository = {
  create: data => Hub.create(data),
  findById: id => Hub.findById(id).lean(),
  findExistingActive: ids => Hub.countDocuments({ _id: { $in: ids }, isActive: true }),
  findAll: () => Hub.find({ isActive: true }).lean()
};
