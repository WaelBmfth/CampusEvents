export const CATEGORY_LABELS = {
  sport: 'Sport',
  culture: 'Culture',
  sciences: 'Sciences',
  autre: 'Autre',
};

export const CATEGORY_OPTIONS = Object.entries(CATEGORY_LABELS).map(
  ([value, label]) => ({ value, label })
);

function parseDate(value) {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

export function formatLongDate(value) {
  const date = parseDate(value);
  if (!date) return '';
  return new Intl.DateTimeFormat('fr-FR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export function formatShortDateTime(value) {
  const date = parseDate(value);
  if (!date) return '';
  return new Intl.DateTimeFormat('fr-FR', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export function formatCommentDate(value) {
  const date = parseDate(value);
  if (!date) return '';
  return new Intl.DateTimeFormat('fr-FR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export function getDayNumber(value) {
  const date = parseDate(value);
  if (!date) return '--';
  return String(date.getDate()).padStart(2, '0');
}

export function getMonthLabel(value) {
  const date = parseDate(value);
  if (!date) return '';
  return new Intl.DateTimeFormat('fr-FR', { month: 'short' })
    .format(date)
    .replace('.', '')
    .toUpperCase();
}

export function toDatetimeLocal(value) {
  const date = value ? parseDate(value) : new Date();
  if (!date) return '';
  const pad = (number) => String(number).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(
    date.getDate()
  )}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function resolveImageUrl(path) {
  if (!path) return '';
  if (/^https?:\/\//i.test(path)) return path;

  const base = (import.meta.env.VITE_API_URL || 'http://localhost:5001/api')
    .replace(/\/api\/?$/, '')
    .replace(/\/$/, '');

  return `${base}${path.startsWith('/') ? '' : '/'}${path}`;
}

export function getOrganizerName(event) {
  if (!event?.organizer) return 'Organisateur';
  if (typeof event.organizer === 'string') return 'Organisateur';
  return event.organizer.name || 'Organisateur';
}

export function getOrganizerId(event) {
  if (!event?.organizer) return '';
  return String(event.organizer._id || event.organizer);
}

export function getUserId(user) {
  return String(user?._id || user?.id || '');
}

export function getInitials(name) {
  if (!name) return '?';
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join('');
}

export function isFutureDateInput(value) {
  if (!value) return false;
  const date = new Date(value);
  return !Number.isNaN(date.getTime()) && date.getTime() > Date.now();
}

export function parseFilenameFromDisposition(disposition) {
  if (!disposition) return '';
  const match = /filename="?([^";]+)"?/i.exec(disposition);
  return match ? match[1] : '';
}
