import axios from 'axios';

export const TOKEN_KEY = 'campusevents_token';
export const USER_KEY = 'campusevents_user';

export const API_BASE_URL = (
  import.meta.env.VITE_API_URL || 'http://localhost:5001/api'
).replace(/\/$/, '');

const http = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
});

http.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) {
    config.headers = config.headers || {};
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

http.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error?.response?.status;
    const url = error?.config?.url || '';
    const isAuthRequest = url.includes('/auth/login') || url.includes('/auth/register');
    const hadToken = Boolean(localStorage.getItem(TOKEN_KEY));

    if (status === 401 && hadToken && !isAuthRequest) {
      localStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem(USER_KEY);
      window.dispatchEvent(new Event('campusevents:unauthorized'));
    }

    return Promise.reject(error);
  }
);

export function getErrorMessage(error, fallback = 'Une erreur est survenue.') {
  const data = error?.response?.data;

  if (data && typeof data === 'object' && !(data instanceof Blob)) {
    const apiMessage = data.error?.message || data.message;
    if (apiMessage) {
      const details = data.error?.details;
      if (Array.isArray(details) && details.length > 0) {
        const detailText = details.map((detail) => detail.message).join(' ');
        return `${apiMessage} ${detailText}`;
      }
      return apiMessage;
    }
  }

  if (error?.message === 'Network Error') {
    return "Impossible de joindre le serveur. Vérifiez que l'API est démarrée.";
  }

  return error?.message || fallback;
}

export default http;
