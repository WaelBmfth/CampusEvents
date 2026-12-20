'use strict';

const express = require('express');
const swaggerUi = require('swagger-ui-express');
const openapiSpec = require('./openapi');

const router = express.Router();

router.get('/openapi.json', (req, res) => {
  res.status(200).json(openapiSpec);
});

router.use(
  '/',
  swaggerUi.serve,
  swaggerUi.setup(openapiSpec, {
    customSiteTitle: 'CampusEvents API — Documentation',
  })
);

module.exports = router;
