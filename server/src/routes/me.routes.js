'use strict';

const express = require('express');
const registrationController = require('../controllers/registration.controller');
const favoriteController = require('../controllers/favorite.controller');
const profileController = require('../controllers/profile.controller');
const { protect } = require('../middlewares/auth');
const { validate } = require('../middlewares/validate');
const { updateProfileValidator } = require('../validators/auth.validator');

const router = express.Router();

router.use(protect);

router.get('/registrations', registrationController.myRegistrations);
router.get('/events', registrationController.myEvents);
router.get('/favorites', favoriteController.list);
router.patch('/favorites/:eventId', favoriteController.toggle);
router.put('/profile', updateProfileValidator, validate, profileController.updateProfile);

module.exports = router;
