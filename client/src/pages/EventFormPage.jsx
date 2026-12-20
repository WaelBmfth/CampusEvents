import React, { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { eventsApi } from '../api';
import { getErrorMessage } from '../api/http';
import EventForm from '../components/EventForm';
import { ErrorState, Loading } from '../components/States';
import { useAuth } from '../context/AuthContext';
import { getOrganizerId, getUserId } from '../utils/format';

export default function EventFormPage() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const { user } = useAuth();
  const navigate = useNavigate();

  const userId = getUserId(user);
  const userRole = user?.role || '';

  const [event, setEvent] = useState(null);
  const [loading, setLoading] = useState(isEdit);
  const [loadError, setLoadError] = useState('');
  const [submitError, setSubmitError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadEvent = useCallback(async () => {
    setSubmitError('');

    if (!isEdit) {
      setEvent(null);
      setLoadError('');
      setLoading(false);
      setSubmitting(false);
      return;
    }

    setLoading(true);
    setLoadError('');
    try {
      const data = await eventsApi.get(id);
      const isOwnerOrAdmin =
        String(getOrganizerId(data)) === userId || userRole === 'admin';

      if (!isOwnerOrAdmin) {
        setEvent(null);
        setLoadError("Vous n'avez pas les droits pour modifier cet événement.");
      } else {
        setEvent(data);
      }
    } catch (error) {
      setEvent(null);
      setLoadError(getErrorMessage(error));
    } finally {
      setLoading(false);
    }
  }, [id, isEdit, userId, userRole]);

  useEffect(() => {
    loadEvent();
  }, [loadEvent]);

  const handleSubmit = async (values, imageFile) => {
    setSubmitting(true);
    setSubmitError('');

    const formData = new FormData();
    formData.append('title', values.title);
    formData.append('description', values.description);
    formData.append('club', values.club);
    formData.append('category', values.category);
    formData.append('date', values.date);
    formData.append('location', values.location);
    formData.append('capacity', String(values.capacity));
    if (imageFile) {
      formData.append('image', imageFile);
    }

    try {
      const saved = isEdit
        ? await eventsApi.update(id, formData)
        : await eventsApi.create(formData);

      navigate(`/events/${saved._id}`, {
        replace: true,
        state: {
          flash: isEdit
            ? 'Événement mis à jour avec succès.'
            : 'Votre événement a été publié.',
        },
      });
    } catch (error) {
      setSubmitError(getErrorMessage(error));
    } finally {
      setSubmitting(false);
    }
  };

  const initialValues = isEdit && event && String(event._id) === String(id)
    ? {
        title: event.title,
        description: event.description,
        club: event.club,
        category: event.category,
        date: event.date,
        location: event.location,
        capacity: event.capacity,
        image: event.image,
      }
    : undefined;

  return (
    <div className="container page">
      <div className="page-head">
        <div>
          <span className="eyebrow eyebrow-dark">Organisation</span>
          <h1>{isEdit ? 'Modifier l’événement' : 'Publier un événement'}</h1>
          <p>
            {isEdit
              ? 'Mettez à jour les informations de votre événement. Les modifications sont visibles immédiatement.'
              : 'Partagez votre événement avec tout le campus : programme, lieu, date et nombre de places.'}
          </p>
        </div>
        <Link to={isEdit ? `/events/${id}` : '/'} className="btn btn-ghost">
          Retour
        </Link>
      </div>

      {loading && <Loading label="Chargement de l’événement…" />}

      {!loading && loadError && (
        <div className="form-panel">
          <ErrorState
            title="Modification impossible"
            message={loadError}
            onRetry={isEdit ? loadEvent : undefined}
          />
          <div className="detail-error-actions">
            <Link to="/" className="btn btn-primary">
              Retour à l’accueil
            </Link>
          </div>
        </div>
      )}

      {!loading && !loadError && (
        <div className="form-panel">
          <EventForm
            key={id || 'new'}
            initialValues={initialValues}
            onSubmit={handleSubmit}
            submitLabel={isEdit ? 'Enregistrer les modifications' : 'Publier l’événement'}
            cancelTo={isEdit ? `/events/${id}` : '/'}
            loading={submitting}
            error={submitError}
          />
        </div>
      )}
    </div>
  );
}
