import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { eventsApi } from '../api';
import { getErrorMessage } from '../api/http';
import EventCard from '../components/EventCard';
import { EmptyState, ErrorState, Loading } from '../components/States';

export default function MyRegistrationsPage() {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadEvents = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await eventsApi.myRegistrations();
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

  return (
    <div className="container page">
      <div className="page-head">
        <div>
          <span className="eyebrow eyebrow-dark">Mon espace</span>
          <h1>Mes inscriptions</h1>
          <p>Retrouvez ici tous les événements auxquels vous êtes inscrit.</p>
        </div>
        <Link to="/" className="btn btn-outline">
          Explorer les événements
        </Link>
      </div>

      {loading && <Loading label="Chargement de vos inscriptions…" />}

      {!loading && error && <ErrorState message={error} onRetry={loadEvents} />}

      {!loading && !error && events.length === 0 && (
        <EmptyState
          title="Vous n’êtes inscrit à aucun événement"
          message="Parcourez l’agenda du campus et inscrivez-vous à l’événement qui vous inspire."
          action={
            <Link to="/" className="btn btn-primary">
              Découvrir les événements
            </Link>
          }
        />
      )}

      {!loading && !error && events.length > 0 && (
        <>
          <p className="list-count">
            {events.length} inscription{events.length > 1 ? 's' : ''}
          </p>
          <div className="events-grid">
            {events.map((event) => (
              <EventCard key={event._id} event={event} />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
