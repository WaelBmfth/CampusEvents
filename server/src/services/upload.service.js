'use strict';

const env = require('../config/env');
const path = require('path');
const fs = require('fs');

const uploadsDir = path.resolve(__dirname, '..', env.uploadDir);

function toPublicPath(filename) {
  return `/uploads/${filename}`;
}

function removeUploadedFile(publicPath) {
  if (!publicPath || typeof publicPath !== 'string' || !publicPath.startsWith('/uploads/')) {
    return;
  }

  const filename = path.basename(publicPath);
  const fullPath = path.join(uploadsDir, filename);

  if (path.dirname(fullPath) !== uploadsDir) {
    return;
  }

  try {
    if (fs.existsSync(fullPath)) {
      fs.unlinkSync(fullPath);
    }
  } catch (error) {
    console.warn('[upload] Impossible de supprimer le fichier :', fullPath);
  }
}

function removeMulterFile(file) {
  if (!file || !file.path) {
    return;
  }

  try {
    if (fs.existsSync(file.path)) {
      fs.unlinkSync(file.path);
    }
  } catch (error) {
  }
}

module.exports = { uploadsDir, toPublicPath, removeUploadedFile, removeMulterFile };
