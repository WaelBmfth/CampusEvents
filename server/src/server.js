'use strict';

const http = require('http');
const env = require('./config/env');
const { connectDB, disconnectDB } = require('./config/db');

function resolveApp() {
  try {
    const loaded = require('./app');

    if (typeof loaded === 'function') {
      return loaded;
    }

    if (loaded && typeof loaded.app === 'function') {
      return loaded.app;
    }

    if (loaded && typeof loaded.default === 'function') {
      return loaded.default;
    }

    throw new Error(
      'src/app.js doit exporter une application Express (module.exports = app).'
    );
  } catch (error) {
    const isMissingApp =
      error &&
      error.code === 'MODULE_NOT_FOUND' &&
      /'\.\/app'/.test(String(error.message));

    if (!isMissingApp) {
      throw error;
    }

    console.warn(
      "[bootstrap] src/app.js introuvable : démarrage avec une application de secours (GET /api/health)."
    );

    const express = require('express');
    const app = express();

    app.use(express.json());
    app.get('/api/health', (req, res) => {
      res.status(200).json({ status: 'ok', service: 'campusevents-api' });
    });

    return app;
  }
}

async function start() {
  await connectDB();

  const app = resolveApp();
  const server = http.createServer(app);

  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(env.port, () => {
      console.log(
        `[server] CampusEvents API démarrée sur http://localhost:${env.port} (${env.nodeEnv})`
      );
      resolve();
    });
  });

  const shutdown = (signal) => {
    console.log(`[server] ${signal} reçu : arrêt en cours…`);

    server.close(() => {
      disconnectDB()
        .catch(() => {})
        .finally(() => process.exit(0));
    });
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));

  return server;
}

if (require.main === module) {
  start().catch((error) => {
    console.error('[server] Échec du démarrage :', error.message);
    process.exit(1);
  });
}

module.exports = { start, resolveApp };
