'use strict';

const env = require('../config/env');
const Event = require('../models/Event');
const User = require('../models/User');
const Comment = require('../models/Comment');
const ApiError = require('../utils/ApiError');
const { ensureObjectId } = require('../utils/objectId');
const { presentEvent } = require('../utils/eventPresenter');
const { toPublicPath, removeUploadedFile } = require('./upload.service');

const CATEGORIES = Event.CATEGORIES || ['sport', 'culture', 'sciences', 'autre'];

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

async function listEvents(query = {}) {
  const filter = {
    status: 'published',
    date: { $gt: new Date() },
  };

  const category = query.category ? String(query.category).trim() : '';
  if (category) {
    if (!CATEGORIES.includes(category)) {
      throw new ApiError(422, 'Catégorie invalide.');
    }
    filter.category = category;
  }

  const q = query.q ? String(query.q).trim() : '';
  if (q) {
    filter.title = { $regex: escapeRegex(q), $options: 'i' };
  }

  const parsedPage = Number.parseInt(query.page, 10);
  const parsedLimit = Number.parseInt(query.limit, 10);
  const page = Number.isFinite(parsedPage) && parsedPage > 0 ? parsedPage : 1;
  const limit = Number.isFinite(parsedLimit) && parsedLimit > 0
    ? Math.min(parsedLimit, env.maxPageSize)
    : env.defaultPageSize;

  const [total, events] = await Promise.all([
    Event.countDocuments(filter),
    Event.find(filter)
      .sort({ date: 1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .populate('organizer', 'name'),
  ]);

  return {
    events: events.map(presentEvent),
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
}

async function getEventById(id) {
  ensureObjectId(id, 'Événement');

  const event = await Event.findById(id).populate('organizer', 'name');
  if (!event) {
    throw new ApiError(404, 'Événement introuvable.');
  }

  return presentEvent(event);
}

async function createEvent(userId, payload, file) {
  const data = {
    title: payload.title,
    description: payload.description,
    club: payload.club,
    category: payload.category,
    date: new Date(payload.date),
    location: payload.location,
    capacity: Number(payload.capacity),
    organizer: userId,
    participants: [],
    status: 'published',
  };

  if (file) {
    data.image = toPublicPath(file.filename);
  }

  const event = await Event.create(data);
  await event.populate('organizer', 'name');

  return presentEvent(event);
}

async function updateEvent(user, id, payload, file) {
  ensureObjectId(id, 'Événement');

  const event = await Event.findById(id);
  if (!event) {
    throw new ApiError(404, 'Événement introuvable.');
  }

  if (String(event.organizer) !== String(user._id) && user.role !== 'admin') {
    throw new ApiError(403, "Vous n'êtes pas autorisé à modifier cet événement.");
  }

  const updates = {};

  ['title', 'description', 'club', 'category', 'location'].forEach((fieldName) => {
    if (payload[fieldName] !== undefined) {
      updates[fieldName] = payload[fieldName];
    }
  });

  if (payload.date !== undefined) {
    updates.date = new Date(payload.date);
  }

  if (payload.capacity !== undefined) {
    const capacity = Number(payload.capacity);
    const registered = event.participants.length;

    if (capacity < registered) {
      throw new ApiError(
        422,
        `La capacité ne peut pas être inférieure au nombre d'inscrits actuel (${registered}).`
      );
    }

    updates.capacity = capacity;
  }

  const previousImage = event.image;

  if (file) {
    updates.image = toPublicPath(file.filename);
  }

  Object.assign(event, updates);
  await event.save();

  if (file && previousImage && previousImage !== updates.image) {
    removeUploadedFile(previousImage);
  }

  await event.populate('organizer', 'name');

  return presentEvent(event);
}

async function deleteEvent(user, id) {
  ensureObjectId(id, 'Événement');

  const event = await Event.findById(id);
  if (!event) {
    throw new ApiError(404, 'Événement introuvable.');
  }

  if (String(event.organizer) !== String(user._id) && user.role !== 'admin') {
    throw new ApiError(403, "Vous n'êtes pas autorisé à supprimer cet événement.");
  }

  const image = event.image;

  await Promise.all([
    Comment.deleteMany({ event: event._id }),
    User.updateMany({ favorites: event._id }, { $pull: { favorites: event._id } }),
    event.deleteOne(),
  ]);

  if (image) {
    removeUploadedFile(image);
  }
}

module.exports = {
  listEvents,
  getEventById,
  createEvent,
  updateEvent,
  deleteEvent,
};
