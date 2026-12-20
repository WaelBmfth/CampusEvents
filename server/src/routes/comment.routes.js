'use strict';

const express = require('express');
const commentController = require('../controllers/comment.controller');
const { protect } = require('../middlewares/auth');

const router = express.Router();

router.delete('/:id', protect, commentController.remove);

module.exports = router;
