'use strict';

const asyncHandler = require('../utils/asyncHandler');
const favoriteService = require('../services/favorite.service');

const toggle = asyncHandler(async (req, res) => {
  const result = await favoriteService.toggleFavorite(req.user._id, req.params.eventId);
  res.status(200).json({
    ...result,
    message: result.favorited ? 'Événement ajouté aux favoris.' : 'Événement retiré des favoris.',
  });
});

const list = asyncHandler(async (req, res) => {
  const events = await favoriteService.listFavorites(req.user._id);
  res.status(200).json({ events });
});

module.exports = { toggle, list };
