'use strict';

const Event = require('../models/Event');
const ApiError = require('../utils/ApiError');
const { ensureObjectId } = require('../utils/objectId');
const { presentEvent } = require('../utils/eventPresenter');

async function registerForEvent(userId, eventId) {
  ensureObjectId(eventId, 'Événement');

  const exists = await Event.exists({ _id: eventId });
  if (!exists) {
    throw new ApiError(404, 'Événement introuvable.');
  }

  const now = new Date();

  const updated = await Event.findOneAndUpdate(
    {
      _id: eventId,
      status: 'published',
      date: { $gt: now },
      participants: { $ne: userId },
      $expr: { $lt: [{ $size: '$participants' }, '$capacity'] },
    },
    { $addToSet: { participants: userId } },
    { new: true }
  ).populate('organizer', 'name');

  if (!updated) {
    const event = await Event.findById(eventId);
    if (!event) {
      throw new ApiError(404, 'Événement introuvable.');
    }

    if (event.status !== 'published') {
      throw new ApiError(409, 'Cet événement est annulé.');
    }

    if (event.date.getTime() <= now.getTime()) {
      throw new ApiError(409, 'Cet événement est déjà passé.');
    }

    if (event.participants.some((participant) => String(participant) === String(userId))) {
      throw new ApiError(409, 'Vous êtes déjà inscrit à cet événement.');
    }

    throw new ApiError(409, 'Cet événement est complet.');
  }

  return presentEvent(updated);
}

async function unregisterFromEvent(userId, eventId) {
  ensureObjectId(eventId, 'Événement');

  const event = await Event.findByIdAndUpdate(
    eventId,
    { $pull: { participants: userId } },
    { new: true }
  );

  if (!event) {
    throw new ApiError(404, 'Événement introuvable.');
  }
}

async function getMyRegistrations(userId) {
  const events = await Event.find({ participants: userId })
    .sort({ date: 1 })
    .populate('organizer', 'name');

  return events.map(presentEvent);
}

async function getMyEvents(userId) {
  const events = await Event.find({ organizer: userId })
    .sort({ date: 1 })
    .populate('organizer', 'name')
    .populate('participants', 'name email');

  return events.map(presentEvent);
}

module.exports = {
  registerForEvent,
  unregisterFromEvent,
  getMyRegistrations,
  getMyEvents,
};
