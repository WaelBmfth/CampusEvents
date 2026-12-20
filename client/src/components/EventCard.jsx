import React from 'react';
import { Link } from 'react-router-dom';
import {
  CATEGORY_LABELS,
  formatShortDateTime,
  getDayNumber,
  getMonthLabel,
  getOrganizerName,
  resolveImageUrl,
} from '../utils/format';

export default function EventCard({ event, footer, eyebrow }) {
  const category = event.category || 'autre';
  const categoryLabel = CATEGORY_LABELS[category] || 'Autre';
  const participantCount = event.participantCount ?? (event.participants?.length || 0);
  const capacity = Number(event.capacity) || 0;
  const remaining = Math.max(0, capacity - participantCount);
  const percent = capacity > 0 ? Math.min(100, Math.round((participantCount / capacity) * 100)) : 0;

  const isPast = event.date && new Date(event.date).getTime() <= Date.now();
  const isCancelled = event.status === 'cancelled';

  return (
    <article className="event-card">
      <Link
        to={`/events/${event._id}`}
        className={`event-card-media category-${category}`}
        aria-label={`Voir l’événement ${event.title}`}
      >
        {event.image ? (
          <img
            src={resolveImageUrl(event.image)}
            alt={`Affiche de ${event.title}`}
            className="event-card-image"
            loading="lazy"
          />
        ) : (
          <div className="event-card-placeholder">
            <span className="placeholder-ring" aria-hidden="true" />
            <span className="placeholder-category">{categoryLabel}</span>
          </div>
        )}
        <div className="event-card-date" aria-hidden="true">
          <strong>{getDayNumber(event.date)}</strong>
          <span>{getMonthLabel(event.date)}</span>
        </div>
        {(isCancelled || isPast) && (
          <span className="badge badge-status">
            {isCancelled ? 'Annulé' : 'Passé'}
          </span>
        )}
      </Link>

      <div className="event-card-body">
        <div className="event-card-top">
          <span className={`badge badge-category category-${category}`}>
            {categoryLabel}
          </span>
          <span className="event-card-club">{event.club}</span>
        </div>

        {eyebrow && <p className="event-card-eyebrow">{eyebrow}</p>}

        <h3 className="event-card-title">
          <Link to={`/events/${event._id}`}>{event.title}</Link>
        </h3>

        <div className="event-card-meta">
          <span className="meta-line">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
              <circle cx="12" cy="12" r="9" />
              <path d="M12 7v5l3 2" />
            </svg>
            {formatShortDateTime(event.date)}
          </span>
          <span className="meta-line">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
              <path d="M12 21s7-5.6 7-11a7 7 0 1 0-14 0c0 5.4 7 11 7 11Z" />
              <circle cx="12" cy="10" r="2.4" />
            </svg>
            {event.location}
          </span>
        </div>

        <div className="capacity">
          <div className="capacity-head">
            <span>
              {participantCount} / {capacity} inscrits
            </span>
            <span className={remaining === 0 ? 'capacity-full' : ''}>
              {remaining > 0
                ? `${remaining} place${remaining > 1 ? 's' : ''} restante${remaining > 1 ? 's' : ''}`
                : 'Complet'}
            </span>
          </div>
          <div className="capacity-bar" aria-hidden="true">
            <span className="capacity-fill" style={{ width: `${percent}%` }} />
          </div>
        </div>

        <div className="event-card-footer">
          <span className="event-card-organizer">
            Par {getOrganizerName(event)}
          </span>
          <Link to={`/events/${event._id}`} className="event-card-link">
            Découvrir
            <span aria-hidden="true">→</span>
          </Link>
        </div>
      </div>

      {footer && <div className="event-card-extra">{footer}</div>}
    </article>
  );
}
