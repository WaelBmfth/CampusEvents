'use strict';

const { body } = require('express-validator');
const { CATEGORIES } = require('../models/Event');

const toCapacity = (value) => {
  if (typeof value === 'string' && value.trim() !== '') {
    return Number(value);
  }
  return value;
};

const isFutureDate = (value) => {
  const date = new Date(value);
  return !Number.isNaN(date.getTime()) && date.getTime() > Date.now();
};

function textRule(field, message, max) {
  return (optional = false) => {
    let chain = body(field);
    if (optional) {
      chain = chain.optional();
    }
    return chain
      .isString()
      .withMessage(message)
      .bail()
      .trim()
      .notEmpty()
      .withMessage(message)
      .bail()
      .isLength({ max })
      .withMessage(`${message.replace(/\.$/, '')} (${max} caractères maximum).`);
  };
}

function titleRule(optional = false) {
  let chain = body('title');
  if (optional) {
    chain = chain.optional();
  }
  return chain
    .isString()
    .withMessage('Le titre est requis.')
    .bail()
    .trim()
    .isLength({ min: 3, max: 100 })
    .withMessage('Le titre doit contenir entre 3 et 100 caractères.');
}

function categoryRule(optional = false) {
  let chain = body('category');
  if (optional) {
    chain = chain.optional();
  }
  return chain
    .isString()
    .withMessage('La catégorie est requise.')
    .bail()
    .isIn(CATEGORIES)
    .withMessage('Catégorie invalide (sport, culture, sciences ou autre).');
}

function dateRule(optional = false) {
  let chain = body('date');
  if (optional) {
    chain = chain.optional();
  }
  return chain
    .notEmpty()
    .withMessage('La date est requise.')
    .bail()
    .custom(isFutureDate)
    .withMessage('La date doit être une date future valide.');
}

function capacityRule(optional = false) {
  let chain = body('capacity');
  if (optional) {
    chain = chain.optional();
  }
  return chain
    .notEmpty()
    .withMessage('La capacité est requise.')
    .bail()
    .customSanitizer(toCapacity)
    .isInt({ min: 1 })
    .withMessage('La capacité doit être un entier supérieur ou égal à 1.');
}

const title = titleRule();
const description = textRule('description', 'La description est requise.', 4000)();
const club = textRule('club', 'Le club organisateur est requis.', 100)();
const category = categoryRule();
const date = dateRule();
const location = textRule('location', 'Le lieu est requis.', 200)();
const capacity = capacityRule();

const createEventValidator = [
  title,
  description,
  club,
  category,
  date,
  location,
  capacity,
];

const updateEventValidator = [
  titleRule(true),
  textRule('description', 'La description est requise.', 4000)(true),
  textRule('club', 'Le club organisateur est requis.', 100)(true),
  categoryRule(true),
  dateRule(true),
  textRule('location', 'Le lieu est requis.', 200)(true),
  capacityRule(true),
];

module.exports = { createEventValidator, updateEventValidator };
