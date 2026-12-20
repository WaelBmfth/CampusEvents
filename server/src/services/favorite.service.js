'use strict';

const User = require('../models/User');
const Event = require('../models/Event');
const ApiError = require('../utils/ApiError');
const { ensureObjectId } = require('../utils/objectId');
const { presentEvent } = require('../utils/eventPresenter');

async function toggleFavorite(userId, eventId) {
  ensureObjectId(eventId, 'Événement');

  const exists = await Event.exists({ _id: eventId });
  if (!exists) {
    throw new ApiError(404, 'Événement introuvable.');
  }

  const user = await User.findById(userId).select('favorites');
  if (!user) {
    throw new ApiError(401, 'Utilisateur introuvable.');
  }

  const alreadyFavorite = user.favorites.some(
    (favorite) => String(favorite) === String(eventId)
  );

  if (alreadyFavorite) {
    await User.updateOne({ _id: userId }, { $pull: { favorites: eventId } });
  } else {
    await User.updateOne({ _id: userId }, { $addToSet: { favorites: eventId } });
  }

  const fresh = await User.findById(userId).select('favorites');

  return {
    favorited: !alreadyFavorite,
    favorites: (fresh.favorites || []).map((favorite) => String(favorite)),
  };
}

async function listFavorites(userId) {
  const user = await User.findById(userId).populate({
    path: 'favorites',
    populate: { path: 'organizer', select: 'name' },
  });

  if (!user) {
    throw new ApiError(401, 'Utilisateur introuvable.');
  }

  return (user.favorites || [])
    .filter(Boolean)
    .sort((a, b) => new Date(a.date) - new Date(b.date))
    .map(presentEvent);
}

module.exports = { toggleFavorite, listFavorites };
