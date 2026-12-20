'use strict';

const env = require('../config/env');
const ApiError = require('../utils/ApiError');
const { removeMulterFile } = require('../services/upload.service');

function errorHandler(err, req, res, next) {
  if (res.headersSent) {
    return next(err);
  }

  if (req.file) {
    removeMulterFile(req.file);
  }

  let status = err.statusCode || err.status || 500;
  let message = err.message || 'Erreur interne du serveur.';
  let details = err.details;

  if (err.type === 'entity.parse.failed') {
    status = 400;
    message = 'Corps de requête JSON invalide.';
  } else if (err.name === 'ValidationError' && err.errors) {
    status = 422;
    message = 'Données invalides.';
    details = Object.values(err.errors).map((error) => ({
      field: error.path,
      message: error.message,
    }));
  } else if (err.name === 'CastError') {
    status = 404;
    message = 'Ressource introuvable.';
  } else if (err.code === 11000) {
    status = 409;
    const field = err.keyPattern ? Object.keys(err.keyPattern)[0] : null;
    message =
      field === 'email'
        ? 'Cet email est déjà utilisé.'
        : 'Cette ressource existe déjà.';
  } else if (err.name === 'MulterError') {
    status = 400;
    message =
      err.code === 'LIMIT_FILE_SIZE'
        ? 'Le fichier dépasse la taille maximale autorisée (5 Mo).'
        : 'Erreur lors du téléversement du fichier.';
  }

  if (status >= 500) {
    console.error('[error]', err);
  }

  const body = { error: { message } };
  if (details) {
    body.error.details = details;
  }

  if (!env.isProduction && status >= 500 && err.stack) {
    body.error.stack = err.stack;
  }

  return res.status(status).json(body);
}

module.exports = { errorHandler };
