'use strict';

const asyncHandler = require('../utils/asyncHandler');
const registrationService = require('../services/registration.service');
const exportService = require('../services/export.service');

const register = asyncHandler(async (req, res) => {
  const event = await registrationService.registerForEvent(req.user._id, req.params.id);
  res.status(201).json({ message: 'Inscription confirmée.', event });
});

const unregister = asyncHandler(async (req, res) => {
  await registrationService.unregisterFromEvent(req.user._id, req.params.id);
  res.status(204).end();
});

const myRegistrations = asyncHandler(async (req, res) => {
  const events = await registrationService.getMyRegistrations(req.user._id);
  res.status(200).json({ events });
});

const myEvents = asyncHandler(async (req, res) => {
  const events = await registrationService.getMyEvents(req.user._id);
  res.status(200).json({ events });
});

const exportCsv = asyncHandler(async (req, res) => {
  const { filename, csv } = await exportService.exportRegistrations(req.user, req.params.id);

  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
  res.status(200).send(csv);
});

module.exports = {
  register,
  unregister,
  myRegistrations,
  myEvents,
  exportCsv,
};
