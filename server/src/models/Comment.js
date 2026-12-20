'use strict';

const mongoose = require('mongoose');

const commentSchema = new mongoose.Schema(
  {
    event: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Event',
      required: true,
      index: true,
    },
    author: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    text: {
      type: String,
      required: [true, 'Le texte du commentaire est requis.'],
      trim: true,
      maxlength: [500, 'Le commentaire ne doit pas dépasser 500 caractères.'],
    },
  },
  {
    timestamps: true,
  }
);

commentSchema.index({ event: 1, createdAt: -1 });

module.exports = mongoose.model('Comment', commentSchema);
