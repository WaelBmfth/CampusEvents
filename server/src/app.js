'use strict';

const path = require('path');
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const env = require('./config/env');
const routes = require('./routes');
const ApiError = require('./utils/ApiError');
const { notFound } = require('./middlewares/notFound');
const { errorHandler } = require('./middlewares/error');

const app = express();

const allowedOrigins = new Set([env.clientUrl]);
if (!env.isProduction) {
  try {
    const clientUrl = new URL(env.clientUrl);
    const portSuffix = clientUrl.port ? `:${clientUrl.port}` : '';
    allowedOrigins.add(`${clientUrl.protocol}//localhost${portSuffix}`);
    allowedOrigins.add(`${clientUrl.protocol}//127.0.0.1${portSuffix}`);
  } catch (error) {
  }
}

app.disable('x-powered-by');

app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  })
);

app.use(
  cors({
    origin(origin, callback) {
      if (!origin || allowedOrigins.has(origin)) {
        return callback(null, true);
      }
      return callback(new ApiError(403, 'Origine non autorisée par CORS.'));
    },
    exposedHeaders: ['Content-Disposition'],
  })
);
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));

if (!env.isTest) {
  app.use(morgan('dev'));
}

app.use(
  '/uploads',
  express.static(path.resolve(__dirname, env.uploadDir), {
    maxAge: '1d',
    fallthrough: true,
  })
);

app.use('/api', routes);

app.use(notFound);
app.use(errorHandler);

module.exports = app;
