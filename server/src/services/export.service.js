'use strict';

const Event = require('../models/Event');
const ApiError = require('../utils/ApiError');
const { ensureObjectId } = require('../utils/objectId');

function csvEscape(value) {
  const str = value === null || value === undefined ? '' : String(value);
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function slugify(value) {
  return String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'evenement';
}

async function exportRegistrations(user, eventId) {
  ensureObjectId(eventId, 'Événement');

  const event = await Event.findById(eventId).populate('participants', 'name email');
  if (!event) {
    throw new ApiError(404, 'Événement introuvable.');
  }

  if (String(event.organizer) !== String(user._id) && user.role !== 'admin') {
    throw new ApiError(403, 'Seul l’organisateur ou un administrateur peut exporter les inscrits.');
  }

  const rows = (event.participants || []).map(
    (participant) => `${csvEscape(participant.name)},${csvEscape(participant.email)}`
  );

  const csv = `\uFEFFNom,Email\r\n${rows.join('\r\n')}${rows.length ? '\r\n' : ''}`;

  return {
    filename: `inscrits-${slugify(event.title)}.csv`,
    csv,
  };
}

module.exports = { exportRegistrations, csvEscape };
