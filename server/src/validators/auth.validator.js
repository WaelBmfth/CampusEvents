'use strict';

const { body } = require('express-validator');

const normalizeEmail = (value) =>
  typeof value === 'string' ? value.trim().toLowerCase() : value;

const registerValidator = [
  body('name')
    .isString()
    .withMessage('Le nom est requis.')
    .bail()
    .trim()
    .isLength({ min: 2, max: 80 })
    .withMessage('Le nom doit contenir entre 2 et 80 caractères.'),
  body('email')
    .customSanitizer(normalizeEmail)
    .isEmail()
    .withMessage('Adresse email invalide.'),
  body('password')
    .isString()
    .withMessage('Le mot de passe est requis.')
    .bail()
    .isLength({ min: 8, max: 128 })
    .withMessage('Le mot de passe doit contenir entre 8 et 128 caractères.'),
  body('field')
    .optional({ values: 'null' })
    .isString()
    .withMessage('La filière doit être une chaîne de caractères.')
    .bail()
    .trim()
    .isLength({ max: 100 })
    .withMessage('La filière ne doit pas dépasser 100 caractères.'),
];

const loginValidator = [
  body('email')
    .customSanitizer(normalizeEmail)
    .isEmail()
    .withMessage('Adresse email invalide.'),
  body('password')
    .isString()
    .withMessage('Le mot de passe est requis.')
    .bail()
    .notEmpty()
    .withMessage('Le mot de passe est requis.'),
];

const updateProfileValidator = [
  body('name')
    .optional()
    .isString()
    .withMessage('Le nom doit être une chaîne de caractères.')
    .bail()
    .trim()
    .isLength({ min: 2, max: 80 })
    .withMessage('Le nom doit contenir entre 2 et 80 caractères.'),
  body('field')
    .optional({ values: 'null' })
    .isString()
    .withMessage('La filière doit être une chaîne de caractères.')
    .bail()
    .trim()
    .isLength({ max: 100 })
    .withMessage('La filière ne doit pas dépasser 100 caractères.'),
  body('password')
    .optional()
    .isString()
    .withMessage('Le mot de passe doit être une chaîne de caractères.')
    .bail()
    .isLength({ min: 8, max: 128 })
    .withMessage('Le mot de passe doit contenir entre 8 et 128 caractères.'),
  body('currentPassword')
    .optional()
    .isString()
    .withMessage('Le mot de passe actuel doit être une chaîne de caractères.'),
];

module.exports = {
  registerValidator,
  loginValidator,
  updateProfileValidator,
};
