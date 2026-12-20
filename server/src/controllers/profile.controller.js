'use strict';

const asyncHandler = require('../utils/asyncHandler');
const userService = require('../services/user.service');

const updateProfile = asyncHandler(async (req, res) => {
  const user = await userService.updateProfile(req.user._id, req.body);
  res.status(200).json({ user });
});

module.exports = { updateProfile };
