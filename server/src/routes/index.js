'use strict';

const express = require('express');
const authRoutes = require('./auth.routes');
const eventRoutes = require('./events.routes');
const eventActionsRoutes = require('./eventActions.routes');
const meRoutes = require('./me.routes');
const commentRoutes = require('./comment.routes');
const docsRoutes = require('../docs');

const router = express.Router();

router.get('/health', (req, res) => {
  res.status(200).json({ status: 'ok', service: 'campusevents-api' });
});

router.use('/auth', authRoutes);

router.use('/events', eventActionsRoutes);
router.use('/events', eventRoutes);

router.use('/me', meRoutes);
router.use('/comments', commentRoutes);
router.use('/docs', docsRoutes);

module.exports = router;
