'use strict';

const mongoose = require('mongoose');
const env = require('./env');

const DEFAULT_OPTIONS = {
  serverSelectionTimeoutMS: 10000,
};

async function connectDB(uri = env.mongoUri) {
  if (mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }

  mongoose.set('strictQuery', true);
  await mongoose.connect(uri, DEFAULT_OPTIONS);

  return mongoose.connection;
}

async function disconnectDB() {
  if (mongoose.connection.readyState === 0) {
    return;
  }

  await mongoose.connection.close();
}

module.exports = { connectDB, disconnectDB };
