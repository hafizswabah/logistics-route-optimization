import Route from "../models/Route.model.js";

export const routeRepository = {
  create: data => Route.create(data),
  findAllActive: () => Route.find({ isActive: true }).lean(),
  findById: id => Route.findById(id),
  updateTraffic: (id, trafficMultiplier) => Route.findByIdAndUpdate(id, { trafficMultiplier }, { new: true, runValidators: true }),
  updateBlocked: (id, isBlocked) => Route.findByIdAndUpdate(id, { isBlocked }, { new: true, runValidators: true }),
  topCandidates: () => Route.find({ isActive: true, isBlocked: false }).sort({ travelTime: 1 }).limit(10000).lean()
};
