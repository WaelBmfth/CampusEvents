import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { eventsApi } from '../api';
import { getErrorMessage } from '../api/http';
import EventCard from '../components/EventCard';
import { EmptyState, ErrorState, Loading } from '../components/States';
import { parseFilenameFromDisposition } from '../utils/format';

export default function MyEventsPage() {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionError, setActionError] = useState('');
  const [exportingId, setExportingId] = useState('');
  const [deletingId, setDeletingId] = useState('');

  const loadEvents = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await eventsApi.myEvents();
      setEvents(data);
    } catch (loadError) {
      setError(getErrorMessage(loadError));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadEvents();
  }, [loadEvents]);

  const handleExport = async (event) => {
    setExportingId(event._id);
    setActionError('');
    try {
      const response = await eventsApi.exportRegistrations(event._id);
      const blob = new Blob([response.data], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download =
        parseFilenameFromDisposition(response.headers?.['content-disposition']) ||
        `inscrits-${event._id}.csv`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
    } catch (exportError) {
      setActionError(getErrorMessage(exportError, 'Export CSV impossible.'));
    } finally {
      setExportingId('');
    }
  };

  const handleDelete = async (event) => {
    if (
      !window.confirm(
        `Supprimer définitivement « ${event.title} » ? Les inscriptions et commentaires associés seront supprimés.`
      )
    ) {
      return;
    }

    setDeletingId(event._id);
    setActionError('');
    try {
      await eventsApi.remove(event._id);
      setEvents((current) => current.filter((item) => item._id !== event._id));
    } catch (deleteError) {
      setActionError(getErrorMessage(deleteError));
    } finally {
      setDeletingId('');
    }
  };

  return (
    <div className="container page">
      <div className="page-head">
        <div>
          <span className="eyebrow eyebrow-dark">Mon espace</span>
          <h1>Mes événements</h1>
          <p>
            Gérez les événements que vous avez publiés, consultez la liste des inscrits
            et exportez-la en CSV.
          </p>
        </div>
        <Link to="/events/new" className="btn btn-primary">
          Publier un événement
        </Link>
      </div>

      {actionError && (
        <div className="alert alert-error" role="alert">
          {actionError}
        </div>
      )}

      {loading && <Loading label="Chargement de vos événements…" />}

      {!loading && error && <ErrorState message={error} onRetry={loadEvents} />}

      {!loading && !error && events.length === 0 && (
        <EmptyState
          title="Vous n’avez publié aucun événement"
          message="Lancez-vous : partagez votre prochain tournoi, atelier ou soirée avec le campus."
          action={
            <Link to="/events/new" className="btn btn-primary">
              Publier mon premier événement
            </Link>
          }
        />
      )}

      {!loading && !error && events.length > 0 && (
        <>
          <p className="list-count">
            {events.length} événement{events.length > 1 ? 's' : ''} organisé
            {events.length > 1 ? 's' : ''}
          </p>
          <div className="events-grid">
            {events.map((event) => {
              const participants = Array.isArray(event.participants)
                ? event.participants
                : [];

              return (
                <EventCard
                  key={event._id}
                  event={event}
                  footer={
                    <>
                      <div className="managed-actions">
                        <Link
                          to={`/events/${event._id}/edit`}
                          className="btn btn-outline btn-sm"
                        >
                          Modifier
                        </Link>
                        <button
                          type="button"
                          className="btn btn-outline btn-sm"
                          onClick={() => handleExport(event)}
                          disabled={exportingId === event._id}
                        >
                          {exportingId === event._id
                            ? 'Export…'
                            : 'Exporter les inscrits (CSV)'}
                        </button>
                        <button
                          type="button"
                          className="btn btn-danger-ghost btn-sm"
                          onClick={() => handleDelete(event)}
                          disabled={deletingId === event._id}
                        >
                          {deletingId === event._id ? 'Suppression…' : 'Supprimer'}
                        </button>
                      </div>

                      <div className="participants-box">
                        <div className="participants-head">
                          <strong>
                            Inscrits ({event.participantCount}/{event.capacity})
                          </strong>
                          <span>Liste nominative</span>
                        </div>
                        {participants.length > 0 ? (
                          <ul className="participants-list">
                            {participants.map((participant) => (
                              <li key={participant._id || participant}>
                                <span className="participant-name">
                                  {participant.name || 'Étudiant'}
                                </span>
                                <span className="participant-email">
                                  {participant.email || ''}
                                </span>
                              </li>
                            ))}
                          </ul>
                        ) : (
                          <p className="participants-empty">
                            Aucun inscrit pour le moment.
                          </p>
                        )}
                      </div>
                    </>
                  }
                />
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
