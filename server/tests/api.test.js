'use strict';

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-secret-campusevents';

const request = require('supertest');
const mongoose = require('mongoose');
const app = require('../src/app');
const { connectDB, disconnectDB } = require('../src/config/db');
const User = require('../src/models/User');
const Event = require('../src/models/Event');
const Comment = require('../src/models/Comment');

let mongoServer;
let sequence = 0;

function uniqueEmail() {
  sequence += 1;
  return `user${sequence}-${Date.now()}@campusevents.test`;
}

function futureIso(days = 7) {
  return new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString();
}

function authHeader(user) {
  return { Authorization: `Bearer ${user.token}` };
}

function eventPayload(overrides = {}) {
  sequence += 1;
  return {
    title: `Événement de test ${sequence}`,
    description: 'Une description complète pour tester les événements du campus.',
    club: 'Club de test',
    category: 'sciences',
    date: futureIso(7),
    location: 'Amphithéâtre A',
    capacity: 10,
    ...overrides,
  };
}

async function makeUser(overrides = {}) {
  const email = overrides.email || uniqueEmail();
  const password = overrides.password || 'Password123!';
  const name = overrides.name || 'Étudiant Test';

  const res = await request(app)
    .post('/api/auth/register')
    .send({ name, email, password, field: overrides.field || 'MPGL2' });

  expect(res.status).toBe(201);

  return {
    token: res.body.token,
    user: res.body.user,
    email,
    password,
    name,
  };
}

async function makeAdmin() {
  const email = uniqueEmail();
  const password = 'Admin123!';

  const created = await User.create({
    name: 'Admin Test',
    email,
    password,
    role: 'admin',
    field: 'Administration',
  });

  const res = await request(app).post('/api/auth/login').send({ email, password });
  expect(res.status).toBe(200);

  return {
    token: res.body.token,
    user: res.body.user,
    email,
    password,
    name: created.name,
  };
}

async function createEventAs(organizer, overrides = {}) {
  const res = await request(app)
    .post('/api/events')
    .set(authHeader(organizer))
    .send(eventPayload(overrides));

  expect(res.status).toBe(201);
  return res.body.event;
}

async function createRawEvent(organizer, overrides = {}) {
  return Event.create({
    title: 'Événement brut',
    description: 'Créé directement en base pour les besoins du test.',
    club: 'Club test',
    category: 'autre',
    date: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000),
    location: 'Salle B',
    capacity: 10,
    organizer: organizer.user._id,
    ...overrides,
  });
}

beforeAll(async () => {
  let uri = process.env.MONGODB_URI_TEST;

  if (!uri) {
    const localUri = 'mongodb://127.0.0.1:27017/campusevents_test';
    try {
      const probe = await mongoose
        .createConnection(localUri, { serverSelectionTimeoutMS: 1500 })
        .asPromise();
      await probe.close();
      uri = localUri;
    } catch (error) {
      const { MongoMemoryServer } = require('mongodb-memory-server');
      mongoServer = await MongoMemoryServer.create();
      uri = mongoServer.getUri('campusevents_test');
    }
  }

  await connectDB(uri);
});

afterAll(async () => {
  await disconnectDB();
  if (mongoServer) {
    await mongoServer.stop();
  }
});

beforeEach(async () => {
  await Promise.all([
    Comment.deleteMany({}),
    Event.deleteMany({}),
    User.deleteMany({}),
  ]);
});

describe('Santé et documentation', () => {
  test('GET /api/health répond 200', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ status: 'ok', service: 'campusevents-api' });
  });

  test('Swagger UI et spécification OpenAPI sont accessibles', async () => {
    const ui = await request(app).get('/api/docs/');
    expect(ui.status).toBe(200);
    expect(ui.text.toLowerCase()).toContain('swagger');

    const spec = await request(app).get('/api/docs/openapi.json');
    expect(spec.status).toBe(200);
    expect(spec.body.openapi).toBe('3.0.3');
    expect(spec.body.paths['/events/{id}/registrations'].post).toBeDefined();
  });

  test('une route inconnue répond 404 avec le format d’erreur', async () => {
    const res = await request(app).get('/api/inexistant');
    expect(res.status).toBe(404);
    expect(res.body.error.message).toBeTruthy();
  });
});

describe('Authentification', () => {
  test('inscription 201, mot de passe jamais sérialisé, email normalisé', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'Sarra Trabelsi',
      email: 'Sarra.Trabelsi@Example.TN',
      password: 'Password123!',
      field: 'Licence Informatique',
      role: 'admin',
    });

    expect(res.status).toBe(201);
    expect(res.body.token).toEqual(expect.any(String));
    expect(res.body.user).toMatchObject({
      name: 'Sarra Trabelsi',
      email: 'sarra.trabelsi@example.tn',
      role: 'student',
      field: 'Licence Informatique',
    });
    expect(res.body.user.password).toBeUndefined();
    expect(JSON.stringify(res.body)).not.toContain('Password123!');
    expect(JSON.stringify(res.body)).not.toContain('"password"');
  });

  test('le mot de passe est stocké haché avec bcrypt', async () => {
    const user = await makeUser({ email: 'hash@test.tn', password: 'Secret123!' });
    const stored = await User.findOne({ email: user.email }).select('+password');
    expect(stored.password).not.toBe('Secret123!');
    expect(stored.password).toMatch(/^\$2[aby]\$/);
  });

  test('email déjà utilisé → 409 (insensible à la casse)', async () => {
    await makeUser({ email: 'doublon@test.tn' });
    const res = await request(app).post('/api/auth/register').send({
      name: 'Autre Personne',
      email: 'DOUBLON@test.tn',
      password: 'Password123!',
    });
    expect(res.status).toBe(409);
    expect(res.body.error.message).toContain('email');
  });

  test('validation inscription : 422 avec détails par champ', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'A',
      email: 'pas-un-email',
      password: '123',
    });
    expect(res.status).toBe(422);
    expect(res.body.error.message).toBe('Données invalides.');
    expect(Array.isArray(res.body.error.details)).toBe(true);
    const fields = res.body.error.details.map((detail) => detail.field);
    expect(fields).toEqual(expect.arrayContaining(['name', 'email', 'password']));

    const sevenChars = await request(app).post('/api/auth/register').send({
      name: 'Mot De Passe Court',
      email: uniqueEmail(),
      password: '1234567',
    });
    expect(sevenChars.status).toBe(422);
  });

  test('login : 401 si identifiants faux, 200 avec { token, user } sinon', async () => {
    const user = await makeUser({ email: 'login@test.tn', password: 'Password123!' });

    const badPassword = await request(app)
      .post('/api/auth/login')
      .send({ email: user.email, password: 'MauvaisMotDePasse!' });
    expect(badPassword.status).toBe(401);

    const unknown = await request(app)
      .post('/api/auth/login')
      .send({ email: 'inconnu@test.tn', password: 'Password123!' });
    expect(unknown.status).toBe(401);

    const ok = await request(app)
      .post('/api/auth/login')
      .send({ email: user.email.toUpperCase(), password: user.password });
    expect(ok.status).toBe(200);
    expect(ok.body.token).toEqual(expect.any(String));
    expect(ok.body.user.email).toBe(user.email);
    expect(ok.body.user.password).toBeUndefined();
  });

  test('GET /api/auth/me : 401 sans jeton ou jeton invalide, 200 avec jeton', async () => {
    const noToken = await request(app).get('/api/auth/me');
    expect(noToken.status).toBe(401);

    const badToken = await request(app)
      .get('/api/auth/me')
      .set('Authorization', 'Bearer jeton.invalide.xyz');
    expect(badToken.status).toBe(401);

    const user = await makeUser();
    const res = await request(app).get('/api/auth/me').set(authHeader(user));
    expect(res.status).toBe(200);
    expect(res.body.user._id).toBe(user.user._id);
    expect(res.body.user.password).toBeUndefined();
  });
});

describe('Événements', () => {
  test('création : 401 sans jeton, 422 si invalide, 201 si valide', async () => {
    const organizer = await makeUser();

    const noAuth = await request(app).post('/api/events').send(eventPayload());
    expect(noAuth.status).toBe(401);

    const invalidCases = [
      eventPayload({ title: 'ab' }),
      eventPayload({ category: 'inconnue' }),
      eventPayload({ capacity: 0 }),
      eventPayload({ capacity: 2.5 }),
      eventPayload({ date: new Date(Date.now() - 86400000).toISOString() }),
      eventPayload({ description: '   ' }),
    ];

    for (const payload of invalidCases) {
      const res = await request(app)
        .post('/api/events')
        .set(authHeader(organizer))
        .send(payload);
      expect(res.status).toBe(422);
    }

    const payload = eventPayload({
      title: 'Hackathon campus durable',
      capacity: 25,
    });
    const created = await request(app)
      .post('/api/events')
      .set(authHeader(organizer))
      .send(payload);

    expect(created.status).toBe(201);
    expect(created.body.event).toMatchObject({
      title: 'Hackathon campus durable',
      capacity: 25,
      participantCount: 0,
      remainingSeats: 25,
      status: 'published',
    });
    expect(created.body.event.organizer.name).toBe(organizer.name);
  });

  test('GET /api/events : uniquement publiés + futurs, recherche, catégorie, pagination', async () => {
    const organizer = await makeUser();

    await createEventAs(organizer, {
      title: 'Tournoi de football',
      category: 'sport',
      date: futureIso(2),
    });
    await createEventAs(organizer, {
      title: 'Concert de jazz',
      category: 'culture',
      date: futureIso(3),
    });
    await createEventAs(organizer, {
      title: 'Atelier de robotique',
      category: 'sciences',
      date: futureIso(4),
    });
    await createRawEvent(organizer, {
      title: 'Événement passé',
      date: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000),
    });
    await createRawEvent(organizer, {
      title: 'Événement annulé',
      status: 'cancelled',
      date: futureIso(6),
    });

    const all = await request(app).get('/api/events');
    expect(all.status).toBe(200);
    expect(all.body.events).toHaveLength(3);
    expect(all.body.events.map((event) => event.title)).toEqual([
      'Tournoi de football',
      'Concert de jazz',
      'Atelier de robotique',
    ]);
    expect(all.body.pagination).toMatchObject({ page: 1, total: 3, totalPages: 1 });

    const search = await request(app).get('/api/events?q=CONCERT');
    expect(search.status).toBe(200);
    expect(search.body.events).toHaveLength(1);
    expect(search.body.events[0].title).toBe('Concert de jazz');

    const category = await request(app).get('/api/events?category=sport');
    expect(category.status).toBe(200);
    expect(category.body.events).toHaveLength(1);
    expect(category.body.events[0].title).toBe('Tournoi de football');

    const invalidCategory = await request(app).get('/api/events?category=musique');
    expect(invalidCategory.status).toBe(422);

    const page1 = await request(app).get('/api/events?page=1&limit=2');
    expect(page1.body.events).toHaveLength(2);
    expect(page1.body.pagination).toMatchObject({
      page: 1,
      limit: 2,
      total: 3,
      totalPages: 2,
    });

    const page2 = await request(app).get('/api/events?page=2&limit=2');
    expect(page2.body.events).toHaveLength(1);
    expect(page2.body.events[0].title).toBe('Atelier de robotique');
  });

  test('GET /api/events/:id : 200, 404 si absent ou identifiant invalide', async () => {
    const organizer = await makeUser();
    const event = await createEventAs(organizer);

    const ok = await request(app).get(`/api/events/${event._id}`);
    expect(ok.status).toBe(200);
    expect(ok.body.event._id).toBe(event._id);

    const missing = await request(app).get(`/api/events/${new mongoose.Types.ObjectId()}`);
    expect(missing.status).toBe(404);

    const malformed = await request(app).get('/api/events/not-an-id');
    expect(malformed.status).toBe(404);
  });

  test('PUT/DELETE : 403 pour un non-organisateur, 200/204 pour l’organisateur ou un admin', async () => {
    const organizer = await makeUser();
    const other = await makeUser();
    const admin = await makeAdmin();
    const event = await createEventAs(organizer);

    const forbiddenUpdate = await request(app)
      .put(`/api/events/${event._id}`)
      .set(authHeader(other))
      .send({ title: 'Tentative de détournement' });
    expect(forbiddenUpdate.status).toBe(403);

    const forbiddenDelete = await request(app)
      .delete(`/api/events/${event._id}`)
      .set(authHeader(other));
    expect(forbiddenDelete.status).toBe(403);

    const updated = await request(app)
      .put(`/api/events/${event._id}`)
      .set(authHeader(organizer))
      .send({ title: 'Titre mis à jour', capacity: 20 });
    expect(updated.status).toBe(200);
    expect(updated.body.event.title).toBe('Titre mis à jour');
    expect(updated.body.event.capacity).toBe(20);

    const adminUpdate = await request(app)
      .put(`/api/events/${event._id}`)
      .set(authHeader(admin))
      .send({ location: 'Nouveau lieu' });
    expect(adminUpdate.status).toBe(200);
    expect(adminUpdate.body.event.location).toBe('Nouveau lieu');

    const pastUpdate = await request(app)
      .put(`/api/events/${event._id}`)
      .set(authHeader(organizer))
      .send({ date: new Date(Date.now() - 86400000).toISOString() });
    expect(pastUpdate.status).toBe(422);
  });

  test('la capacité ne peut pas passer sous le nombre d’inscrits', async () => {
    const organizer = await makeUser();
    const event = await createEventAs(organizer, { capacity: 3 });
    const [user1, user2] = await Promise.all([makeUser(), makeUser()]);

    await request(app)
      .post(`/api/events/${event._id}/registrations`)
      .set(authHeader(user1))
      .expect(201);
    await request(app)
      .post(`/api/events/${event._id}/registrations`)
      .set(authHeader(user2))
      .expect(201);

    const tooSmall = await request(app)
      .put(`/api/events/${event._id}`)
      .set(authHeader(organizer))
      .send({ capacity: 1 });
    expect(tooSmall.status).toBe(422);
    expect(tooSmall.body.error.message).toContain('inscrits');

    const exact = await request(app)
      .put(`/api/events/${event._id}`)
      .set(authHeader(organizer))
      .send({ capacity: 2 });
    expect(exact.status).toBe(200);
    expect(exact.body.event.capacity).toBe(2);
  });

  test('DELETE nettoie les commentaires et les favoris associés', async () => {
    const organizer = await makeUser();
    const admin = await makeAdmin();
    const event = await createEventAs(organizer);

    await request(app)
      .post(`/api/events/${event._id}/comments`)
      .set(authHeader(organizer))
      .send({ text: 'Un commentaire à nettoyer.' })
      .expect(201);
    await request(app)
      .patch(`/api/me/favorites/${event._id}`)
      .set(authHeader(organizer))
      .expect(200);

    const deleted = await request(app)
      .delete(`/api/events/${event._id}`)
      .set(authHeader(admin));
    expect(deleted.status).toBe(204);

    const getAfter = await request(app).get(`/api/events/${event._id}`);
    expect(getAfter.status).toBe(404);

    expect(await Comment.countDocuments({ event: event._id })).toBe(0);
    const user = await User.findById(organizer.user._id);
    expect(user.favorites).toHaveLength(0);
  });
});

describe('Inscriptions', () => {
  test('parcours complet : inscrire, déjà inscrit 409, complet 409, désinscrire 204', async () => {
    const organizer = await makeUser();
    const user1 = await makeUser();
    const user2 = await makeUser();
    const event = await createEventAs(organizer, { capacity: 1 });

    const noAuth = await request(app).post(`/api/events/${event._id}/registrations`);
    expect(noAuth.status).toBe(401);

    const first = await request(app)
      .post(`/api/events/${event._id}/registrations`)
      .set(authHeader(user1));
    expect(first.status).toBe(201);
    expect(first.body.event.participantCount).toBe(1);
    expect(first.body.event.remainingSeats).toBe(0);

    const duplicate = await request(app)
      .post(`/api/events/${event._id}/registrations`)
      .set(authHeader(user1));
    expect(duplicate.status).toBe(409);
    expect(duplicate.body.error.message).toContain('déjà inscrit');

    const full = await request(app)
      .post(`/api/events/${event._id}/registrations`)
      .set(authHeader(user2));
    expect(full.status).toBe(409);
    expect(full.body.error.message).toContain('complet');

    const unregister = await request(app)
      .delete(`/api/events/${event._id}/registrations`)
      .set(authHeader(user1));
    expect(unregister.status).toBe(204);

    const afterUnregister = await request(app).get(`/api/events/${event._id}`);
    expect(afterUnregister.body.event.participantCount).toBe(0);

    const secondUser = await request(app)
      .post(`/api/events/${event._id}/registrations`)
      .set(authHeader(user2));
    expect(secondUser.status).toBe(201);
  });

  test('404 pour un événement absent, 409 pour passé ou annulé', async () => {
    const organizer = await makeUser();
    const user = await makeUser();

    const missing = await request(app)
      .post(`/api/events/${new mongoose.Types.ObjectId()}/registrations`)
      .set(authHeader(user));
    expect(missing.status).toBe(404);

    const past = await createRawEvent(organizer, {
      date: new Date(Date.now() - 86400000),
    });
    const pastRes = await request(app)
      .post(`/api/events/${past._id}/registrations`)
      .set(authHeader(user));
    expect(pastRes.status).toBe(409);
    expect(pastRes.body.error.message).toContain('passé');

    const cancelled = await createRawEvent(organizer, { status: 'cancelled' });
    const cancelledRes = await request(app)
      .post(`/api/events/${cancelled._id}/registrations`)
      .set(authHeader(user));
    expect(cancelledRes.status).toBe(409);
    expect(cancelledRes.body.error.message).toContain('annulé');
  });

  test('concurrence : N inscriptions simultanées ne dépassent jamais la capacité', async () => {
    const organizer = await makeUser();
    const event = await createEventAs(organizer, { capacity: 2 });

    const users = [];
    for (let index = 0; index < 6; index += 1) {
      users.push(await makeUser());
    }

    const responses = await Promise.all(
      users.map((user) =>
        request(app)
          .post(`/api/events/${event._id}/registrations`)
          .set(authHeader(user))
      )
    );

    const successes = responses.filter((res) => res.status === 201);
    const conflicts = responses.filter((res) => res.status === 409);

    expect(successes).toHaveLength(2);
    expect(conflicts).toHaveLength(4);

    const stored = await Event.findById(event._id);
    expect(stored.participants).toHaveLength(2);
    expect(new Set(stored.participants.map(String)).size).toBe(2);
  });

  test('GET /api/me/registrations et /api/me/events (inscrits peuplés sans mot de passe)', async () => {
    const organizer = await makeUser({ name: 'Organisateur Test' });
    const participant = await makeUser({ name: 'Participant Test' });
    const other = await makeUser();
    const event = await createEventAs(organizer);

    await request(app)
      .post(`/api/events/${event._id}/registrations`)
      .set(authHeader(participant))
      .expect(201);

    const mine = await request(app)
      .get('/api/me/registrations')
      .set(authHeader(participant));
    expect(mine.status).toBe(200);
    expect(mine.body.events).toHaveLength(1);
    expect(mine.body.events[0]._id).toBe(event._id);

    const none = await request(app).get('/api/me/registrations').set(authHeader(other));
    expect(none.body.events).toHaveLength(0);

    const organized = await request(app)
      .get('/api/me/events')
      .set(authHeader(organizer));
    expect(organized.status).toBe(200);
    expect(organized.body.events).toHaveLength(1);
    expect(organized.body.events[0].participants).toHaveLength(1);
    expect(organized.body.events[0].participants[0]).toMatchObject({
      name: 'Participant Test',
      email: participant.email,
    });
    expect(organized.body.events[0].participants[0].password).toBeUndefined();

    const otherOrganized = await request(app)
      .get('/api/me/events')
      .set(authHeader(other));
    expect(otherOrganized.body.events).toHaveLength(0);
  });
});

describe('Commentaires', () => {
  test('lister, ajouter avec validation, supprimer selon les droits', async () => {
    const organizer = await makeUser();
    const author = await makeUser({ name: 'Auteur Commentaire' });
    const other = await makeUser();
    const admin = await makeAdmin();
    const event = await createEventAs(organizer);

    const initial = await request(app).get(`/api/events/${event._id}/comments`);
    expect(initial.status).toBe(200);
    expect(initial.body.comments).toEqual([]);

    const noAuth = await request(app)
      .post(`/api/events/${event._id}/comments`)
      .send({ text: 'Sans jeton' });
    expect(noAuth.status).toBe(401);

    const empty = await request(app)
      .post(`/api/events/${event._id}/comments`)
      .set(authHeader(author))
      .send({ text: '   ' });
    expect(empty.status).toBe(422);

    const tooLong = await request(app)
      .post(`/api/events/${event._id}/comments`)
      .set(authHeader(author))
      .send({ text: 'x'.repeat(501) });
    expect(tooLong.status).toBe(422);

    const created = await request(app)
      .post(`/api/events/${event._id}/comments`)
      .set(authHeader(author))
      .send({ text: 'Très bel événement, vivement samedi !' });
    expect(created.status).toBe(201);
    expect(created.body.comment).toMatchObject({
      text: 'Très bel événement, vivement samedi !',
      author: { name: 'Auteur Commentaire' },
    });

    const otherComment = await request(app)
      .post(`/api/events/${event._id}/comments`)
      .set(authHeader(other))
      .send({ text: 'Commentaire à supprimer par un admin.' });
    expect(otherComment.status).toBe(201);

    const list = await request(app).get(`/api/events/${event._id}/comments`);
    expect(list.status).toBe(200);
    expect(list.body.comments).toHaveLength(2);

    const forbidden = await request(app)
      .delete(`/api/comments/${created.body.comment._id}`)
      .set(authHeader(other));
    expect(forbidden.status).toBe(403);

    const authorDelete = await request(app)
      .delete(`/api/comments/${created.body.comment._id}`)
      .set(authHeader(author));
    expect(authorDelete.status).toBe(204);

    const adminDelete = await request(app)
      .delete(`/api/comments/${otherComment.body.comment._id}`)
      .set(authHeader(admin));
    expect(adminDelete.status).toBe(204);

    const after = await request(app).get(`/api/events/${event._id}/comments`);
    expect(after.body.comments).toHaveLength(0);

    const unknownEvent = await request(app).get(
      `/api/events/${new mongoose.Types.ObjectId()}/comments`
    );
    expect(unknownEvent.status).toBe(404);
  });
});

describe('Favoris et profil', () => {
  test('bascule des favoris et liste des favoris', async () => {
    const organizer = await makeUser();
    const user = await makeUser();
    const event = await createEventAs(organizer);

    const add = await request(app)
      .patch(`/api/me/favorites/${event._id}`)
      .set(authHeader(user));
    expect(add.status).toBe(200);
    expect(add.body.favorited).toBe(true);
    expect(add.body.favorites).toContain(event._id);

    const list = await request(app).get('/api/me/favorites').set(authHeader(user));
    expect(list.status).toBe(200);
    expect(list.body.events).toHaveLength(1);
    expect(list.body.events[0]._id).toBe(event._id);

    const remove = await request(app)
      .patch(`/api/me/favorites/${event._id}`)
      .set(authHeader(user));
    expect(remove.status).toBe(200);
    expect(remove.body.favorited).toBe(false);

    const listAfter = await request(app).get('/api/me/favorites').set(authHeader(user));
    expect(listAfter.body.events).toHaveLength(0);

    const unknown = await request(app)
      .patch(`/api/me/favorites/${new mongoose.Types.ObjectId()}`)
      .set(authHeader(user));
    expect(unknown.status).toBe(404);

    const noAuth = await request(app).patch(`/api/me/favorites/${event._id}`);
    expect(noAuth.status).toBe(401);
  });

  test('mise à jour du profil : nom, filière, mot de passe', async () => {
    const user = await makeUser({ name: 'Ancien Nom', field: 'Ancienne Filière' });

    const noAuth = await request(app).put('/api/me/profile').send({ name: 'X Y' });
    expect(noAuth.status).toBe(401);

    const invalid = await request(app)
      .put('/api/me/profile')
      .set(authHeader(user))
      .send({ name: 'A' });
    expect(invalid.status).toBe(422);

    const updated = await request(app)
      .put('/api/me/profile')
      .set(authHeader(user))
      .send({ name: 'Nouveau Nom', field: 'Génie Logiciel' });
    expect(updated.status).toBe(200);
    expect(updated.body.user).toMatchObject({
      name: 'Nouveau Nom',
      field: 'Génie Logiciel',
    });
    expect(updated.body.user.password).toBeUndefined();

    const wrongCurrent = await request(app)
      .put('/api/me/profile')
      .set(authHeader(user))
      .send({ password: 'NouveauPass123!', currentPassword: 'MauvaisMotDePasse' });
    expect(wrongCurrent.status).toBe(400);

    const passwordChanged = await request(app)
      .put('/api/me/profile')
      .set(authHeader(user))
      .send({ password: 'NouveauPass123!', currentPassword: user.password });
    expect(passwordChanged.status).toBe(200);
    expect(passwordChanged.body.user.password).toBeUndefined();

    const oldLogin = await request(app)
      .post('/api/auth/login')
      .send({ email: user.email, password: user.password });
    expect(oldLogin.status).toBe(401);

    const newLogin = await request(app)
      .post('/api/auth/login')
      .send({ email: user.email, password: 'NouveauPass123!' });
    expect(newLogin.status).toBe(200);
    expect(newLogin.body.user.name).toBe('Nouveau Nom');
  });
});

describe('Export CSV et téléversement d’affiche', () => {
  test('export CSV : organisateur 200, autre utilisateur 403, admin 200', async () => {
    const organizer = await makeUser();
    const admin = await makeAdmin();
    const participant1 = await makeUser({ name: 'Alice Martin' });
    const participant2 = await makeUser({ name: 'Bob Durand' });
    const other = await makeUser();
    const event = await createEventAs(organizer, { title: 'Gala de fin d’année' });

    await request(app)
      .post(`/api/events/${event._id}/registrations`)
      .set(authHeader(participant1))
      .expect(201);
    await request(app)
      .post(`/api/events/${event._id}/registrations`)
      .set(authHeader(participant2))
      .expect(201);

    const noAuth = await request(app).get(
      `/api/events/${event._id}/registrations/export`
    );
    expect(noAuth.status).toBe(401);

    const forbidden = await request(app)
      .get(`/api/events/${event._id}/registrations/export`)
      .set(authHeader(other));
    expect(forbidden.status).toBe(403);

    const exported = await request(app)
      .get(`/api/events/${event._id}/registrations/export`)
      .set(authHeader(organizer));
    expect(exported.status).toBe(200);
    expect(exported.headers['content-type']).toMatch(/text\/csv/);
    expect(exported.headers['content-disposition']).toMatch(/attachment; filename="inscrits-.*\.csv"/);
    expect(exported.text).toContain('Nom,Email');
    expect(exported.text).toContain('Alice Martin');
    expect(exported.text).toContain(participant1.email);
    expect(exported.text).toContain('Bob Durand');
    expect(exported.text).toContain(participant2.email);

    const adminExport = await request(app)
      .get(`/api/events/${event._id}/registrations/export`)
      .set(authHeader(admin));
    expect(adminExport.status).toBe(200);
  });

  test('upload d’affiche : image acceptée et servie, fichier non-image refusé', async () => {
    const organizer = await makeUser();
    const validFields = eventPayload({ title: 'Événement avec affiche' });
    const png = Buffer.from(
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAusB9Y9Z4i8AAAAASUVORK5CYII=',
      'base64'
    );

    const created = await request(app)
      .post('/api/events')
      .set(authHeader(organizer))
      .field('title', validFields.title)
      .field('description', validFields.description)
      .field('club', validFields.club)
      .field('category', validFields.category)
      .field('date', validFields.date)
      .field('location', validFields.location)
      .field('capacity', String(validFields.capacity))
      .attach('image', png, { filename: 'affiche.png', contentType: 'image/png' });

    expect(created.status).toBe(201);
    expect(created.body.event.image).toMatch(/^\/uploads\/event-.*\.png$/);

    const imageRes = await request(app).get(created.body.event.image);
    expect(imageRes.status).toBe(200);
    expect(imageRes.headers['content-type']).toMatch(/image\/png/);

    const rejectedFields = eventPayload({ title: 'Événement avec fichier refusé' });
    const rejected = await request(app)
      .post('/api/events')
      .set(authHeader(organizer))
      .field('title', rejectedFields.title)
      .field('description', rejectedFields.description)
      .field('club', rejectedFields.club)
      .field('category', rejectedFields.category)
      .field('date', rejectedFields.date)
      .field('location', rejectedFields.location)
      .field('capacity', String(rejectedFields.capacity))
      .attach('image', Buffer.from('pas une image'), {
        filename: 'notes.txt',
        contentType: 'text/plain',
      });

    expect(rejected.status).toBe(400);

    const deleted = await request(app)
      .delete(`/api/events/${created.body.event._id}`)
      .set(authHeader(organizer));
    expect(deleted.status).toBe(204);

    const imageAfterDelete = await request(app).get(created.body.event.image);
    expect(imageAfterDelete.status).toBe(404);
  });
});
