'use strict';

const asyncHandler = require('../utils/asyncHandler');
const commentService = require('../services/comment.service');

const list = asyncHandler(async (req, res) => {
  const comments = await commentService.listComments(req.params.id);
  res.status(200).json({ comments });
});

const add = asyncHandler(async (req, res) => {
  const comment = await commentService.addComment(req.user._id, req.params.id, req.body.text);
  res.status(201).json({ comment });
});

const remove = asyncHandler(async (req, res) => {
  await commentService.deleteComment(req.user, req.params.id);
  res.status(204).end();
});

module.exports = { list, add, remove };
