'use strict';

const jwt = require('jsonwebtoken');
const env = require('../config/env');
const User = require('../models/User');
const ApiError = require('../utils/ApiError');

function signToken(user) {
  return jwt.sign(
    { sub: user._id.toString(), role: user.role },
    env.jwtSecret,
    { expiresIn: env.jwtExpiresIn }
  );
}

async function register(payload) {
  const email = String(payload.email || '').trim().toLowerCase();

  const existing = await User.findOne({ email });
  if (existing) {
    throw new ApiError(409, 'Cet email est déjà utilisé.');
  }

  const user = await User.create({
    name: payload.name,
    email,
    password: payload.password,
    field: payload.field || '',
    role: 'student',
  });

  return { token: signToken(user), user: user.toJSON() };
}

async function login(payload) {
  const email = String(payload.email || '').trim().toLowerCase();

  const user = await User.findOne({ email }).select('+password');
  if (!user || !(await user.comparePassword(payload.password))) {
    throw new ApiError(401, 'Email ou mot de passe incorrect.');
  }

  return { token: signToken(user), user: user.toJSON() };
}

async function getMe(userId) {
  const user = await User.findById(userId);
  if (!user) {
    throw new ApiError(401, 'Utilisateur introuvable.');
  }
  return user.toJSON();
}

module.exports = { register, login, getMe };
