import Route from "../models/Route.model.js";
export const routeRepository = {
  create: data => Route.create(data),
  findAllActive: () => Route.find({ isActive: true }).select("sourceHub destinationHub distance travelTime fuelCost trafficMultiplier isBlocked isActive").lean(),
  findById: id => Route.findById(id),
  async updateTraffic(id, trafficMultiplier) {
    const route = await Route.findById(id);
    if (!route) return null;
    route.trafficMultiplier = trafficMultiplier;
    return route.save(); // pre-validate middleware also refreshes materialized effectiveTravelTime
  },
  updateBlocked: (id, isBlocked) => Route.findByIdAndUpdate(id, { $set: { isBlocked } }, { new: true, runValidators: true }),
  topFastest: (k = 5) => Route.find({ isActive: true, isBlocked: false })
    .sort({ effectiveTravelTime: 1, _id: 1 }).limit(Math.min(Math.max(Number(k) || 5, 1), 100)).lean()
};
