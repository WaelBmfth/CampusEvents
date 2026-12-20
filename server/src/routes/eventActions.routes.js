'use strict';

const express = require('express');
const registrationController = require('../controllers/registration.controller');
const commentController = require('../controllers/comment.controller');
const { protect } = require('../middlewares/auth');
const { validate } = require('../middlewares/validate');
const { commentValidator } = require('../validators/interaction.validator');

const router = express.Router();

router.post('/:id/registrations', protect, registrationController.register);
router.delete('/:id/registrations', protect, registrationController.unregister);
router.get('/:id/registrations/export', protect, registrationController.exportCsv);

router.get('/:id/comments', commentController.list);
router.post('/:id/comments', protect, commentValidator, validate, commentController.add);

module.exports = router;
