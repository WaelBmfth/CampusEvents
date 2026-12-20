import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { favoritesApi } from '../api';
import { getErrorMessage } from '../api/http';
import EventCard from '../components/EventCard';
import { EmptyState, ErrorState, Loading } from '../components/States';

export default function MyFavoritesPage() {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionError, setActionError] = useState('');
  const [removingId, setRemovingId] = useState('');

  const loadFavorites = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await favoritesApi.list();
      setEvents(data);
    } catch (loadError) {
      setError(getErrorMessage(loadError));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadFavorites();
  }, [loadFavorites]);

  const handleRemove = async (event) => {
    setRemovingId(event._id);
    setActionError('');
    try {
      await favoritesApi.toggle(event._id);
      setEvents((current) => current.filter((item) => item._id !== event._id));
    } catch (toggleError) {
      setActionError(getErrorMessage(toggleError));
    } finally {
      setRemovingId('');
    }
  };

  return (
    <div className="container page">
      <div className="page-head">
        <div>
          <span className="eyebrow eyebrow-dark">Mon espace</span>
          <h1>Mes favoris</h1>
          <p>Les événements que vous avez mis de côté pour ne pas les oublier.</p>
        </div>
        <Link to="/" className="btn btn-outline">
          Explorer les événements
        </Link>
      </div>

      {actionError && (
        <div className="alert alert-error" role="alert">
          {actionError}
        </div>
      )}

      {loading && <Loading label="Chargement de vos favoris…" />}

      {!loading && error && <ErrorState message={error} onRetry={loadFavorites} />}

      {!loading && !error && events.length === 0 && (
        <EmptyState
          title="Aucun favori pour le moment"
          message="Ajoutez des événements à vos favoris depuis leur page de détail pour les retrouver ici."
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
            {events.length} favori{events.length > 1 ? 's' : ''}
          </p>
          <div className="events-grid">
            {events.map((event) => (
              <EventCard
                key={event._id}
                event={event}
                footer={
                  <div className="managed-actions">
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      onClick={() => handleRemove(event)}
                      disabled={removingId === event._id}
                    >
                      {removingId === event._id
                        ? 'Retrait…'
                        : 'Retirer des favoris'}
                    </button>
                  </div>
                }
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
