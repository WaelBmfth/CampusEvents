import http from './http';

export const eventsApi = {
  list: (params = {}) =>
    http.get('/events', { params }).then((response) => response.data),
  get: (id) => http.get(`/events/${id}`).then((response) => response.data.event),
  create: (formData) =>
    http.post('/events', formData).then((response) => response.data.event),
  update: (id, formData) =>
    http.put(`/events/${id}`, formData).then((response) => response.data.event),
  remove: (id) => http.delete(`/events/${id}`),
  register: (id) =>
    http.post(`/events/${id}/registrations`).then((response) => response.data),
  unregister: (id) => http.delete(`/events/${id}/registrations`),
  myRegistrations: () =>
    http.get('/me/registrations').then((response) => response.data.events),
  myEvents: () => http.get('/me/events').then((response) => response.data.events),
  exportRegistrations: (id) =>
    http.get(`/events/${id}/registrations/export`, { responseType: 'blob' }),
};

export const commentsApi = {
  list: (eventId) =>
    http
      .get(`/events/${eventId}/comments`)
      .then((response) => response.data.comments),
  add: (eventId, text) =>
    http
      .post(`/events/${eventId}/comments`, { text })
      .then((response) => response.data.comment),
  remove: (commentId) => http.delete(`/comments/${commentId}`),
};

export const favoritesApi = {
  list: () => http.get('/me/favorites').then((response) => response.data.events),
  toggle: (eventId) =>
    http.patch(`/me/favorites/${eventId}`).then((response) => response.data),
};

export const profileApi = {
  update: (payload) =>
    http.put('/me/profile', payload).then((response) => response.data.user),
};
