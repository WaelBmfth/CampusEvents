'use strict';

const jwt = require('jsonwebtoken');
const env = require('../config/env');
const User = require('../models/User');
const ApiError = require('../utils/ApiError');

async function protect(req, res, next) {
  try {
    const header = req.headers.authorization || '';

    if (!header.startsWith('Bearer ')) {
      throw new ApiError(401, 'Authentification requise.');
    }

    const token = header.slice(7).trim();
    if (!token) {
      throw new ApiError(401, 'Authentification requise.');
    }

    let payload;
    try {
      payload = jwt.verify(token, env.jwtSecret);
    } catch (error) {
      throw new ApiError(401, 'Jeton invalide ou expiré.');
    }

    const userId = payload.sub || payload.id || payload.userId;
    if (!userId) {
      throw new ApiError(401, 'Jeton invalide ou expiré.');
    }

    const user = await User.findById(userId);
    if (!user) {
      throw new ApiError(401, 'Utilisateur introuvable.');
    }

    req.user = user;
    return next();
  } catch (error) {
    return next(error);
  }
}

module.exports = { protect };
