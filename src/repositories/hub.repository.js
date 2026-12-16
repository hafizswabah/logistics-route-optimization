import Hub from "../models/Hub.model.js";
export const hubRepository = {
  create: data => Hub.create(data),
  findById: id => Hub.findById(id).lean(),
  findAll: () => Hub.find({ isActive: true }).lean()
};
