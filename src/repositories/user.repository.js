import User from "../models/User.model.js";
export const userRepository = {
  create: data => User.create(data),
  findByEmail: email => User.findOne({ email: email.toLowerCase() }).select("+passwordHash +refreshTokenHash"),
  findById: id => User.findById(id),
  save: user => user.save(),
  list: () => User.find({}).select("name email role isActive createdAt").lean()
};
