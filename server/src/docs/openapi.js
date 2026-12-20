'use strict';

const json = (schema) => ({
  'application/json': { schema },
});

const errorRef = { $ref: '#/components/schemas/Error' };
const eventRef = { $ref: '#/components/schemas/Event' };
const userRef = { $ref: '#/components/schemas/User' };

const standardErrors = {
  '400': {
    description: 'Requête invalide',
    content: json(errorRef),
  },
  '401': {
    description: 'Authentification requise ou jeton invalide',
    content: json(errorRef),
  },
  '403': {
    description: 'Accès refusé',
    content: json(errorRef),
  },
  '404': {
    description: 'Ressource introuvable',
    content: json(errorRef),
  },
  '409': {
    description: 'Conflit (email déjà utilisé, événement complet, déjà inscrit, etc.)',
    content: json(errorRef),
  },
  '422': {
    description: 'Données invalides',
    content: json(errorRef),
  },
};

const openapiSpec = {
  openapi: '3.0.3',
  info: {
    title: 'CampusEvents API',
    version: '1.0.0',
    description:
      "API REST de gestion des événements des clubs étudiants. Authentification par JWT " +
      "(Bearer), mots de passe hachés avec bcrypt, contrôle des droits côté serveur.",
  },
  servers: [{ url: '/api', description: 'API CampusEvents' }],
  tags: [
    { name: 'Auth', description: 'Inscription, connexion, profil courant' },
    { name: 'Événements', description: 'CRUD et consultation des événements' },
    { name: 'Inscriptions', description: 'Inscription, désinscription, mes inscriptions, export CSV' },
    { name: 'Commentaires', description: 'Commentaires sur les événements' },
    { name: 'Espace personnel', description: 'Mes événements, favoris, profil' },
    { name: 'Système', description: 'Santé et documentation' },
  ],
  components: {
    securitySchemes: {
      bearerAuth: {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
      },
    },
    schemas: {
      Error: {
        type: 'object',
        properties: {
          error: {
            type: 'object',
            properties: {
              message: { type: 'string' },
              details: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    field: { type: 'string' },
                    message: { type: 'string' },
                  },
                },
              },
            },
            required: ['message'],
          },
        },
        required: ['error'],
      },
      User: {
        type: 'object',
        properties: {
          _id: { type: 'string' },
          name: { type: 'string' },
          email: { type: 'string', format: 'email' },
          role: { type: 'string', enum: ['student', 'admin'] },
          field: { type: 'string' },
          favorites: { type: 'array', items: { type: 'string' } },
          createdAt: { type: 'string', format: 'date-time' },
          updatedAt: { type: 'string', format: 'date-time' },
        },
      },
      EventInput: {
        type: 'object',
        required: ['title', 'description', 'club', 'category', 'date', 'location', 'capacity'],
        properties: {
          title: { type: 'string', minLength: 3, maxLength: 100 },
          description: { type: 'string', maxLength: 4000 },
          club: { type: 'string', maxLength: 100 },
          category: { type: 'string', enum: ['sport', 'culture', 'sciences', 'autre'] },
          date: { type: 'string', format: 'date-time', description: 'Date future' },
          location: { type: 'string', maxLength: 200 },
          capacity: { type: 'integer', minimum: 1 },
        },
      },
      EventUpdateInput: {
        type: 'object',
        properties: {
          title: { type: 'string', minLength: 3, maxLength: 100 },
          description: { type: 'string', maxLength: 4000 },
          club: { type: 'string', maxLength: 100 },
          category: { type: 'string', enum: ['sport', 'culture', 'sciences', 'autre'] },
          date: { type: 'string', format: 'date-time' },
          location: { type: 'string', maxLength: 200 },
          capacity: { type: 'integer', minimum: 1 },
        },
      },
      Event: {
        type: 'object',
        properties: {
          _id: { type: 'string' },
          title: { type: 'string' },
          description: { type: 'string' },
          club: { type: 'string' },
          category: { type: 'string', enum: ['sport', 'culture', 'sciences', 'autre'] },
          date: { type: 'string', format: 'date-time' },
          location: { type: 'string' },
          capacity: { type: 'integer' },
          organizer: {
            oneOf: [
              { type: 'string' },
              {
                type: 'object',
                properties: { _id: { type: 'string' }, name: { type: 'string' } },
              },
            ],
          },
          participants: {
            type: 'array',
            items: {
              oneOf: [
                { type: 'string' },
                {
                  type: 'object',
                  properties: {
                    _id: { type: 'string' },
                    name: { type: 'string' },
                    email: { type: 'string' },
                  },
                },
              ],
            },
          },
          participantCount: { type: 'integer' },
          remainingSeats: { type: 'integer' },
          status: { type: 'string', enum: ['published', 'cancelled'] },
          image: { type: 'string', description: 'URL publique de l’affiche (/uploads/...)' },
          createdAt: { type: 'string', format: 'date-time' },
          updatedAt: { type: 'string', format: 'date-time' },
        },
      },
      Comment: {
        type: 'object',
        properties: {
          _id: { type: 'string' },
          event: { type: 'string' },
          author: {
            type: 'object',
            properties: { _id: { type: 'string' }, name: { type: 'string' } },
          },
          text: { type: 'string', maxLength: 500 },
          createdAt: { type: 'string', format: 'date-time' },
        },
      },
    },
    parameters: {
      EventId: {
        name: 'id',
        in: 'path',
        required: true,
        schema: { type: 'string' },
        description: "Identifiant Mongo de l'événement",
      },
    },
  },
  paths: {
    '/health': {
      get: {
        tags: ['Système'],
        summary: "État de santé de l'API",
        responses: {
          200: {
            description: 'API opérationnelle',
            content: json({
              type: 'object',
              properties: { status: { type: 'string' }, service: { type: 'string' } },
            }),
          },
        },
      },
    },
    '/auth/register': {
      post: {
        tags: ['Auth'],
        summary: 'Créer un compte étudiant',
        requestBody: {
          required: true,
          content: json({
            type: 'object',
            required: ['name', 'email', 'password'],
            properties: {
              name: { type: 'string', minLength: 2, maxLength: 80 },
              email: { type: 'string', format: 'email' },
              password: { type: 'string', minLength: 8 },
              field: { type: 'string', maxLength: 100 },
            },
          }),
        },
        responses: {
          201: {
            description: 'Compte créé',
            content: json({
              type: 'object',
              properties: {
                token: { type: 'string' },
                user: userRef,
              },
            }),
          },
          409: standardErrors['409'],
          422: standardErrors['422'],
        },
      },
    },
    '/auth/login': {
      post: {
        tags: ['Auth'],
        summary: 'Se connecter',
        requestBody: {
          required: true,
          content: json({
            type: 'object',
            required: ['email', 'password'],
            properties: {
              email: { type: 'string', format: 'email' },
              password: { type: 'string' },
            },
          }),
        },
        responses: {
          200: {
            description: 'Connexion réussie',
            content: json({
              type: 'object',
              properties: {
                token: { type: 'string' },
                user: userRef,
              },
            }),
          },
          401: standardErrors['401'],
          422: standardErrors['422'],
        },
      },
    },
    '/auth/me': {
      get: {
        tags: ['Auth'],
        summary: "Profil de l'utilisateur connecté",
        security: [{ bearerAuth: [] }],
        responses: {
          200: {
            description: 'Utilisateur courant',
            content: json({ type: 'object', properties: { user: userRef } }),
          },
          401: standardErrors['401'],
        },
      },
    },
    '/events': {
      get: {
        tags: ['Événements'],
        summary: 'Lister les événements publiés à venir',
        parameters: [
          { name: 'q', in: 'query', schema: { type: 'string' }, description: 'Recherche sur le titre' },
          {
            name: 'category',
            in: 'query',
            schema: { type: 'string', enum: ['sport', 'culture', 'sciences', 'autre'] },
          },
          { name: 'page', in: 'query', schema: { type: 'integer', minimum: 1, default: 1 } },
          { name: 'limit', in: 'query', schema: { type: 'integer', minimum: 1, maximum: 50 } },
        ],
        responses: {
          200: {
            description: 'Liste paginée',
            content: json({
              type: 'object',
              properties: {
                events: { type: 'array', items: eventRef },
                pagination: {
                  type: 'object',
                  properties: {
                    page: { type: 'integer' },
                    limit: { type: 'integer' },
                    total: { type: 'integer' },
                    totalPages: { type: 'integer' },
                  },
                },
              },
            }),
          },
          422: standardErrors['422'],
        },
      },
      post: {
        tags: ['Événements'],
        summary: 'Publier un événement (JSON ou multipart avec affiche)',
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'application/json': { schema: { $ref: '#/components/schemas/EventInput' } },
            'multipart/form-data': {
              schema: {
                allOf: [
                  { $ref: '#/components/schemas/EventInput' },
                  {
                    type: 'object',
                    properties: {
                      image: { type: 'string', format: 'binary', description: 'Affiche (JPG, PNG, WEBP, GIF, 5 Mo max)' },
                    },
                  },
                ],
              },
            },
          },
        },
        responses: {
          201: {
            description: 'Événement créé',
            content: json({ type: 'object', properties: { event: eventRef } }),
          },
          400: standardErrors['400'],
          401: standardErrors['401'],
          422: standardErrors['422'],
        },
      },
    },
    '/events/{id}': {
      parameters: [{ $ref: '#/components/parameters/EventId' }],
      get: {
        tags: ['Événements'],
        summary: "Détail d'un événement",
        responses: {
          200: {
            description: 'Événement',
            content: json({ type: 'object', properties: { event: eventRef } }),
          },
          404: standardErrors['404'],
        },
      },
      put: {
        tags: ['Événements'],
        summary: 'Modifier un événement (organisateur ou admin)',
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'application/json': { schema: { $ref: '#/components/schemas/EventUpdateInput' } },
            'multipart/form-data': {
              schema: {
                allOf: [
                  { $ref: '#/components/schemas/EventUpdateInput' },
                  {
                    type: 'object',
                    properties: {
                      image: { type: 'string', format: 'binary' },
                    },
                  },
                ],
              },
            },
          },
        },
        responses: {
          200: {
            description: 'Événement mis à jour',
            content: json({ type: 'object', properties: { event: eventRef } }),
          },
          400: standardErrors['400'],
          401: standardErrors['401'],
          403: standardErrors['403'],
          404: standardErrors['404'],
          422: standardErrors['422'],
        },
      },
      delete: {
        tags: ['Événements'],
        summary: 'Supprimer un événement (organisateur ou admin)',
        security: [{ bearerAuth: [] }],
        responses: {
          204: { description: 'Événement supprimé' },
          401: standardErrors['401'],
          403: standardErrors['403'],
          404: standardErrors['404'],
        },
      },
    },
    '/events/{id}/registrations': {
      parameters: [{ $ref: '#/components/parameters/EventId' }],
      post: {
        tags: ['Inscriptions'],
        summary: "S'inscrire à un événement (opération atomique)",
        security: [{ bearerAuth: [] }],
        responses: {
          201: {
            description: 'Inscription confirmée',
            content: json({
              type: 'object',
              properties: { message: { type: 'string' }, event: eventRef },
            }),
          },
          401: standardErrors['401'],
          404: standardErrors['404'],
          409: standardErrors['409'],
        },
      },
      delete: {
        tags: ['Inscriptions'],
        summary: 'Se désinscrire',
        security: [{ bearerAuth: [] }],
        responses: {
          204: { description: 'Désinscription effectuée' },
          401: standardErrors['401'],
          404: standardErrors['404'],
        },
      },
    },
    '/events/{id}/registrations/export': {
      parameters: [{ $ref: '#/components/parameters/EventId' }],
      get: {
        tags: ['Inscriptions'],
        summary: 'Exporter les inscrits en CSV (organisateur ou admin)',
        security: [{ bearerAuth: [] }],
        responses: {
          200: {
            description: 'Fichier CSV',
            content: {
              'text/csv': { schema: { type: 'string' } },
            },
          },
          401: standardErrors['401'],
          403: standardErrors['403'],
          404: standardErrors['404'],
        },
      },
    },
    '/events/{id}/comments': {
      parameters: [{ $ref: '#/components/parameters/EventId' }],
      get: {
        tags: ['Commentaires'],
        summary: "Lister les commentaires d'un événement",
        responses: {
          200: {
            description: 'Commentaires (du plus récent au plus ancien)',
            content: json({
              type: 'object',
              properties: {
                comments: { type: 'array', items: { $ref: '#/components/schemas/Comment' } },
              },
            }),
          },
          404: standardErrors['404'],
        },
      },
      post: {
        tags: ['Commentaires'],
        summary: 'Ajouter un commentaire',
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: json({
            type: 'object',
            required: ['text'],
            properties: { text: { type: 'string', maxLength: 500 } },
          }),
        },
        responses: {
          201: {
            description: 'Commentaire créé',
            content: json({
              type: 'object',
              properties: { comment: { $ref: '#/components/schemas/Comment' } },
            }),
          },
          401: standardErrors['401'],
          404: standardErrors['404'],
          422: standardErrors['422'],
        },
      },
    },
    '/comments/{id}': {
      delete: {
        tags: ['Commentaires'],
        summary: 'Supprimer un commentaire (auteur ou admin)',
        security: [{ bearerAuth: [] }],
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'string' } },
        ],
        responses: {
          204: { description: 'Commentaire supprimé' },
          401: standardErrors['401'],
          403: standardErrors['403'],
          404: standardErrors['404'],
        },
      },
    },
    '/me/registrations': {
      get: {
        tags: ['Inscriptions'],
        summary: 'Mes inscriptions',
        security: [{ bearerAuth: [] }],
        responses: {
          200: {
            description: 'Événements auxquels je suis inscrit',
            content: json({
              type: 'object',
              properties: { events: { type: 'array', items: eventRef } },
            }),
          },
          401: standardErrors['401'],
        },
      },
    },
    '/me/events': {
      get: {
        tags: ['Espace personnel'],
        summary: 'Mes événements organisés avec la liste des inscrits',
        security: [{ bearerAuth: [] }],
        responses: {
          200: {
            description: 'Mes événements',
            content: json({
              type: 'object',
              properties: { events: { type: 'array', items: eventRef } },
            }),
          },
          401: standardErrors['401'],
        },
      },
    },
    '/me/favorites': {
      get: {
        tags: ['Espace personnel'],
        summary: 'Mes favoris',
        security: [{ bearerAuth: [] }],
        responses: {
          200: {
            description: 'Événements favoris',
            content: json({
              type: 'object',
              properties: { events: { type: 'array', items: eventRef } },
            }),
          },
          401: standardErrors['401'],
        },
      },
    },
    '/me/favorites/{eventId}': {
      patch: {
        tags: ['Espace personnel'],
        summary: 'Ajouter ou retirer un favori (bascule)',
        security: [{ bearerAuth: [] }],
        parameters: [
          { name: 'eventId', in: 'path', required: true, schema: { type: 'string' } },
        ],
        responses: {
          200: {
            description: 'État du favori',
            content: json({
              type: 'object',
              properties: {
                favorited: { type: 'boolean' },
                favorites: { type: 'array', items: { type: 'string' } },
                message: { type: 'string' },
              },
            }),
          },
          401: standardErrors['401'],
          404: standardErrors['404'],
        },
      },
    },
    '/me/profile': {
      put: {
        tags: ['Espace personnel'],
        summary: 'Mettre à jour nom, filière et/ou mot de passe',
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: json({
            type: 'object',
            properties: {
              name: { type: 'string', minLength: 2, maxLength: 80 },
              field: { type: 'string', maxLength: 100 },
              password: { type: 'string', minLength: 8, maxLength: 128 },
              currentPassword: {
                type: 'string',
                description: 'Optionnel : vérifié silencieusement s’il est fourni avec un nouveau mot de passe',
              },
            },
          }),
        },
        responses: {
          200: {
            description: 'Profil mis à jour',
            content: json({ type: 'object', properties: { user: userRef } }),
          },
          400: standardErrors['400'],
          401: standardErrors['401'],
          422: standardErrors['422'],
        },
      },
    },
  },
};

module.exports = openapiSpec;
