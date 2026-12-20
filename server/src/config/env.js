'use strict';

const path = require('path');
const dotenv = require('dotenv');

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const nodeEnv = process.env.NODE_ENV || 'development';
const isProduction = nodeEnv === 'production';
const isTest = nodeEnv === 'test';

const DEV_JWT_SECRET = 'dev-only-insecure-secret-change-me';

function resolveJwtSecret() {
  const secret = process.env.JWT_SECRET;

  if (secret && secret.trim().length > 0) {
    return secret;
  }

  if (isProduction) {
    throw new Error(
      'JWT_SECRET est manquant : définissez-le dans server/.env avant de démarrer en production.'
    );
  }

  console.warn(
    '[config] JWT_SECRET absent : utilisation d\'un secret de développement. ' +
      'Copiez server/.env.example vers server/.env.'
  );

  return DEV_JWT_SECRET;
}

function toInt(value, fallback) {
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) ? parsed : fallback;
}

const env = {
  nodeEnv,
  isProduction,
  isTest,
  port: toInt(process.env.PORT, 5001),
  mongoUri:
    process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/campusevents',
  mongoUriTest: process.env.MONGODB_URI_TEST || '',
  jwtSecret: resolveJwtSecret(),
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  bcryptSaltRounds: toInt(process.env.BCRYPT_SALT_ROUNDS, 10),
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
  uploadDir: process.env.UPLOAD_DIR || 'uploads',
  defaultPageSize: toInt(process.env.DEFAULT_PAGE_SIZE, 9),
  maxPageSize: toInt(process.env.MAX_PAGE_SIZE, 50),
};

module.exports = env;
