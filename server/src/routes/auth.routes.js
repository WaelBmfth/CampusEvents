'use strict';

const express = require('express');
const authController = require('../controllers/auth.controller');
const { protect } = require('../middlewares/auth');
const { validate } = require('../middlewares/validate');
const {
  registerValidator,
  loginValidator,
} = require('../validators/auth.validator');

const router = express.Router();

router.post('/register', registerValidator, validate, authController.register);
router.post('/login', loginValidator, validate, authController.login);
router.get('/me', protect, authController.me);

module.exports = router;
