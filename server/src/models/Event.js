'use strict';

const mongoose = require('mongoose');

const CATEGORIES = ['sport', 'culture', 'sciences', 'autre'];

const eventSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Le titre est requis.'],
      trim: true,
      minlength: [3, 'Le titre doit contenir entre 3 et 100 caractères.'],
      maxlength: [100, 'Le titre doit contenir entre 3 et 100 caractères.'],
    },
    description: {
      type: String,
      required: [true, 'La description est requise.'],
      trim: true,
      maxlength: [4000, 'La description est trop longue.'],
    },
    club: {
      type: String,
      required: [true, 'Le club organisateur est requis.'],
      trim: true,
      maxlength: [100, 'Le nom du club est trop long.'],
    },
    category: {
      type: String,
      enum: {
        values: CATEGORIES,
        message: 'Catégorie invalide.',
      },
      required: [true, 'La catégorie est requise.'],
    },
    date: {
      type: Date,
      required: [true, 'La date est requise.'],
    },
    location: {
      type: String,
      required: [true, 'Le lieu est requis.'],
      trim: true,
      maxlength: [200, 'Le lieu est trop long.'],
    },
    capacity: {
      type: Number,
      required: [true, 'La capacité est requise.'],
      min: [1, 'La capacité doit être au moins égale à 1.'],
      validate: {
        validator: Number.isInteger,
        message: 'La capacité doit être un entier.',
      },
    },
    organizer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    participants: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
      },
    ],
    status: {
      type: String,
      enum: ['published', 'cancelled'],
      default: 'published',
    },
    image: {
      type: String,
      default: '',
    },
  },
  {
    timestamps: true,
  }
);

eventSchema.index({ status: 1, date: 1 });

eventSchema.set('toJSON', {
  transform: (doc, ret) => {
    delete ret.__v;
    return ret;
  },
});

module.exports = mongoose.model('Event', eventSchema);
module.exports.CATEGORIES = CATEGORIES;
