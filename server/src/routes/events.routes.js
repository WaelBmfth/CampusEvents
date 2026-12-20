'use strict';

const express = require('express');
const eventController = require('../controllers/event.controller');
const { protect } = require('../middlewares/auth');
const { upload } = require('../middlewares/upload');
const { validate } = require('../middlewares/validate');
const {
  createEventValidator,
  updateEventValidator,
} = require('../validators/event.validator');

const router = express.Router();

router.get('/', eventController.listEvents);
router.get('/:id', eventController.getEvent);
router.post(
  '/',
  protect,
  upload.single('image'),
  createEventValidator,
  validate,
  eventController.createEvent
);
router.put(
  '/:id',
  protect,
  upload.single('image'),
  updateEventValidator,
  validate,
  eventController.updateEvent
);
router.delete('/:id', protect, eventController.deleteEvent);

module.exports = router;
