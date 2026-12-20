'use strict';

const User = require('../models/User');
const ApiError = require('../utils/ApiError');

async function updateProfile(userId, payload) {
  const user = await User.findById(userId).select('+password');
  if (!user) {
    throw new ApiError(401, 'Utilisateur introuvable.');
  }

  if (payload.name !== undefined) {
    user.name = payload.name;
  }

  if (payload.field !== undefined) {
    user.field = payload.field;
  }

  if (payload.password !== undefined) {
    if (payload.currentPassword !== undefined) {
      const matches = await user.comparePassword(payload.currentPassword);
      if (!matches) {
        throw new ApiError(400, 'Mot de passe actuel incorrect.');
      }
    }
    user.password = payload.password;
  }

  await user.save();

  return user.toJSON();
}

module.exports = { updateProfile };
