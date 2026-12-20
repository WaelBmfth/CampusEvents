'use strict';

const { body } = require('express-validator');

const commentValidator = [
  body('text')
    .isString()
    .withMessage('Le texte du commentaire est requis.')
    .bail()
    .trim()
    .notEmpty()
    .withMessage('Le commentaire ne peut pas être vide.')
    .bail()
    .isLength({ max: 500 })
    .withMessage('Le commentaire ne doit pas dépasser 500 caractères.'),
];

module.exports = { commentValidator };
