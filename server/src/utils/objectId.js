'use strict';

const mongoose = require('mongoose');
const ApiError = require('./ApiError');

function ensureObjectId(id, label = 'Ressource') {
  if (!mongoose.Types.ObjectId.isValid(String(id))) {
    throw new ApiError(404, `${label} introuvable.`);
  }
}

module.exports = { ensureObjectId };
