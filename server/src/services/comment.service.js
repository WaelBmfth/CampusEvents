'use strict';

const Event = require('../models/Event');
const Comment = require('../models/Comment');
const ApiError = require('../utils/ApiError');
const { ensureObjectId } = require('../utils/objectId');

async function listComments(eventId) {
  ensureObjectId(eventId, 'Événement');

  const exists = await Event.exists({ _id: eventId });
  if (!exists) {
    throw new ApiError(404, 'Événement introuvable.');
  }

  const comments = await Comment.find({ event: eventId })
    .sort({ createdAt: -1 })
    .populate('author', 'name');

  return comments.map((comment) => {
    const obj = comment.toObject();
    delete obj.__v;
    return obj;
  });
}

async function addComment(userId, eventId, text) {
  ensureObjectId(eventId, 'Événement');

  const exists = await Event.exists({ _id: eventId });
  if (!exists) {
    throw new ApiError(404, 'Événement introuvable.');
  }

  const comment = await Comment.create({
    event: eventId,
    author: userId,
    text,
  });

  await comment.populate('author', 'name');

  const obj = comment.toObject();
  delete obj.__v;
  return obj;
}

async function deleteComment(user, commentId) {
  ensureObjectId(commentId, 'Commentaire');

  const comment = await Comment.findById(commentId);
  if (!comment) {
    throw new ApiError(404, 'Commentaire introuvable.');
  }

  if (String(comment.author) !== String(user._id) && user.role !== 'admin') {
    throw new ApiError(403, "Vous n'êtes pas autorisé à supprimer ce commentaire.");
  }

  await comment.deleteOne();
}

module.exports = { listComments, addComment, deleteComment };
