'use strict';

const asyncHandler = require('../utils/asyncHandler');
const eventService = require('../services/event.service');

const listEvents = asyncHandler(async (req, res) => {
  const result = await eventService.listEvents(req.query);
  res.status(200).json(result);
});

const getEvent = asyncHandler(async (req, res) => {
  const event = await eventService.getEventById(req.params.id);
  res.status(200).json({ event });
});

const createEvent = asyncHandler(async (req, res) => {
  const event = await eventService.createEvent(req.user._id, req.body, req.file);
  res.status(201).json({ event });
});

const updateEvent = asyncHandler(async (req, res) => {
  const event = await eventService.updateEvent(req.user, req.params.id, req.body, req.file);
  res.status(200).json({ event });
});

const deleteEvent = asyncHandler(async (req, res) => {
  await eventService.deleteEvent(req.user, req.params.id);
  res.status(204).end();
});

module.exports = {
  listEvents,
  getEvent,
  createEvent,
  updateEvent,
  deleteEvent,
};
