import React, { useCallback, useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { commentsApi, eventsApi, favoritesApi } from '../api';
import { getErrorMessage } from '../api/http';
import { ErrorState, Loading } from '../components/States';
import { useAuth } from '../context/AuthContext';
import {
  CATEGORY_LABELS,
  formatCommentDate,
  formatLongDate,
  getDayNumber,
  getInitials,
  getMonthLabel,
  getOrganizerId,
  getOrganizerName,
  getUserId,
  resolveImageUrl,
} from '../utils/format';

export default function EventDetailPage() {
  const { id } = useParams();
  const { user, isAuthenticated, updateUser } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const flash = location.state?.flash || '';

  const [event, setEvent] = useState(null);
  const [comments, setComments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [actionLoading, setActionLoading] = useState(false);
  const [actionError, setActionError] = useState('');
  const [actionMessage, setActionMessage] = useState(flash);
  const [deleting, setDeleting] = useState(false);
  const [favoriteLoading, setFavoriteLoading] = useState(false);

  const [commentText, setCommentText] = useState('');
  const [commentError, setCommentError] = useState('');
  const [commentSubmitting, setCommentSubmitting] = useState(false);
  const [deletingCommentId, setDeletingCommentId] = useState('');

  const loadEvent = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [eventData, commentsData] = await Promise.all([
        eventsApi.get(id),
        commentsApi.list(id).catch(() => []),
      ]);
      setEvent(eventData);
      setComments(commentsData);
    } catch (loadError) {
      setEvent(null);
      setError(getErrorMessage(loadError));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadEvent();
  }, [loadEvent]);

  useEffect(() => {
    if (flash) {
      setActionMessage(flash);
    }
  }, [flash]);

  const userId = getUserId(user);

  const handleRegister = async () => {
    if (!isAuthenticated) {
      navigate('/login', { state: { from: `/events/${id}` } });
      return;
    }

    setActionLoading(true);
    setActionError('');
    setActionMessage('');
    try {
      const data = await eventsApi.register(id);
      setEvent(data.event);
      setActionMessage(data.message || 'Inscription confirmée.');
    } catch (registerError) {
      setActionError(getErrorMessage(registerError));
      if (registerError?.response?.status === 404) {
        setError('Événement introuvable.');
      }
    } finally {
      setActionLoading(false);
    }
  };

  const handleUnregister = async () => {
    if (!window.confirm('Voulez-vous vraiment vous désinscrire de cet événement ?')) {
      return;
    }

    setActionLoading(true);
    setActionError('');
    setActionMessage('');
    try {
      await eventsApi.unregister(id);
      const refreshed = await eventsApi.get(id);
      setEvent(refreshed);
      setActionMessage('Votre désinscription a bien été enregistrée.');
    } catch (unregisterError) {
      setActionError(getErrorMessage(unregisterError));
    } finally {
      setActionLoading(false);
    }
  };

  const handleDeleteEvent = async () => {
    if (
      !window.confirm(
        'Supprimer définitivement cet événement ? Les inscriptions et commentaires associés seront aussi supprimés.'
      )
    ) {
      return;
    }

    setDeleting(true);
    setActionError('');
    try {
      await eventsApi.remove(id);
      navigate('/me/events', { replace: true });
    } catch (deleteError) {
      setActionError(getErrorMessage(deleteError));
      setDeleting(false);
    }
  };

  const handleToggleFavorite = async () => {
    if (!isAuthenticated) {
      navigate('/login', { state: { from: `/events/${id}` } });
      return;
    }

    setFavoriteLoading(true);
    setActionError('');
    setActionMessage('');
    try {
      const result = await favoritesApi.toggle(id);
      updateUser({ ...user, favorites: result.favorites });
      setActionMessage(result.message);
    } catch (favoriteError) {
      setActionError(getErrorMessage(favoriteError));
    } finally {
      setFavoriteLoading(false);
    }
  };

  const handleAddComment = async (submitEvent) => {
    submitEvent.preventDefault();
    const text = commentText.trim();

    if (!text) {
      setCommentError('Le commentaire ne peut pas être vide.');
      return;
    }
    if (text.length > 500) {
      setCommentError('Le commentaire ne doit pas dépasser 500 caractères.');
      return;
    }

    setCommentSubmitting(true);
    setCommentError('');
    try {
      const comment = await commentsApi.add(id, text);
      setComments((current) => [comment, ...current]);
      setCommentText('');
    } catch (addError) {
      setCommentError(getErrorMessage(addError));
    } finally {
      setCommentSubmitting(false);
    }
  };

  const handleDeleteComment = async (commentId) => {
    if (!window.confirm('Supprimer ce commentaire ?')) {
      return;
    }

    setDeletingCommentId(commentId);
    setCommentError('');
    try {
      await commentsApi.remove(commentId);
      setComments((current) => current.filter((comment) => comment._id !== commentId));
    } catch (deleteError) {
      setCommentError(getErrorMessage(deleteError));
    } finally {
      setDeletingCommentId('');
    }
  };

  if (loading) {
    return (
      <div className="container detail-page">
        <Loading label="Chargement de l’événement…" />
      </div>
    );
  }

  if (error || !event) {
    return (
      <div className="container detail-page">
        <ErrorState
          title="Événement introuvable"
          message={error || "Cet événement n'existe pas ou a été supprimé."}
          onRetry={loadEvent}
        />
        <div className="detail-error-actions">
          <Link to="/" className="btn btn-primary">
            Retour aux événements
          </Link>
        </div>
      </div>
    );
  }

  const category = event.category || 'autre';
  const categoryLabel = CATEGORY_LABELS[category] || 'Autre';
  const participantCount =
    event.participantCount ?? (event.participants?.length || 0);
  const capacity = Number(event.capacity) || 0;
  const remaining = Math.max(0, capacity - participantCount);
  const percent =
    capacity > 0 ? Math.min(100, Math.round((participantCount / capacity) * 100)) : 0;

  const isPast = new Date(event.date).getTime() <= Date.now();
  const isCancelled = event.status === 'cancelled';
  const isFull = remaining <= 0;

  const isOwner = Boolean(
    user &&
      (String(getOrganizerId(event)) === userId || user.role === 'admin')
  );

  const isRegistered = Boolean(
    user &&
      Array.isArray(event.participants) &&
      event.participants.some(
        (participant) => String(participant?._id || participant) === userId
      )
  );

  const isFavorite = Boolean(
    user &&
      Array.isArray(user.favorites) &&
      user.favorites.some((favorite) => String(favorite?._id || favorite) === String(event._id))
  );

  const canRegister = !isPast && !isCancelled && !isFull && !isRegistered;

  let registrationLabel = 'S’inscrire';
  if (!isAuthenticated) registrationLabel = 'Se connecter pour s’inscrire';
  if (isRegistered) registrationLabel = 'Se désinscrire';
  if (!isRegistered && isFull && !isPast && !isCancelled) registrationLabel = 'Complet';
  if (isPast && !isRegistered) registrationLabel = 'Événement passé';
  if (isCancelled) registrationLabel = 'Événement annulé';

  const registrationDisabled =
    actionLoading ||
    isCancelled ||
    (isPast && !isRegistered) ||
    (!isRegistered && isFull);

  const onRegistrationClick = isRegistered ? handleUnregister : handleRegister;

  return (
    <div className="container detail-page">
      <nav className="breadcrumb" aria-label="Fil d’Ariane">
        <Link to="/">Accueil</Link>
        <span aria-hidden="true">/</span>
        <span>{categoryLabel}</span>
        <span aria-hidden="true">/</span>
        <span className="breadcrumb-current">{event.title}</span>
      </nav>

      {actionMessage && (
        <div className="alert alert-success" role="status">
          {actionMessage}
        </div>
      )}
      {actionError && (
        <div className="alert alert-error" role="alert">
          {actionError}
        </div>
      )}

      <header className="detail-head">
        <div className="detail-badges">
          <span className={`badge badge-category category-${category}`}>
            {categoryLabel}
          </span>
          {isCancelled && <span className="badge badge-status">Annulé</span>}
          {isPast && !isCancelled && <span className="badge badge-status">Passé</span>}
          {isOwner && <span className="badge badge-owner">Vous organisez cet événement</span>}
        </div>
        <h1>{event.title}</h1>
        <p className="detail-subtitle">
          Proposé par <strong>{event.club}</strong> · organisé par{' '}
          {getOrganizerName(event)}
        </p>
      </header>

      <div className="detail-grid">
        <div className="detail-main">
          {event.image ? (
            <div className="detail-hero-image">
              <img
                src={resolveImageUrl(event.image)}
                alt={`Affiche de ${event.title}`}
              />
            </div>
          ) : (
            <div className={`detail-placeholder category-${category}`} aria-hidden="true">
              <span className="detail-placeholder-category">{categoryLabel}</span>
              <strong>{event.title}</strong>
              <span className="detail-placeholder-club">{event.club}</span>
            </div>
          )}

          <section className="detail-section">
            <h2>À propos de l’événement</h2>
            <p className="prose">{event.description}</p>
          </section>

          <section className="detail-section comments-section">
            <div className="section-head">
              <h2>Commentaires</h2>
              <span className="count-pill">{comments.length}</span>
            </div>

            {isAuthenticated ? (
              <form className="comment-form" onSubmit={handleAddComment}>
                {commentError && (
                  <div className="alert alert-error" role="alert">
                    {commentError}
                  </div>
                )}
                <div className="comment-form-row">
                  <span className="avatar avatar-sm">{getInitials(user?.name)}</span>
                  <div className="field comment-field">
                    <label htmlFor="comment-text" className="sr-only">
                      Ajouter un commentaire
                    </label>
                    <textarea
                      id="comment-text"
                      rows={2}
                      value={commentText}
                      onChange={(changeEvent) => setCommentText(changeEvent.target.value)}
                      placeholder="Partagez votre question ou votre enthousiasme…"
                      maxLength={500}
                    />
                    <span className="form-help">{commentText.length}/500</span>
                  </div>
                </div>
                <div className="comment-form-actions">
                  <button
                    type="submit"
                    className="btn btn-primary btn-sm"
                    disabled={commentSubmitting}
                  >
                    {commentSubmitting ? 'Envoi…' : 'Publier le commentaire'}
                  </button>
                </div>
              </form>
            ) : (
              <div className="comment-login-prompt">
                <p>
                  Connectez-vous pour participer à la discussion et poser vos questions.
                </p>
                <Link
                  to="/login"
                  state={{ from: `/events/${id}` }}
                  className="btn btn-outline btn-sm"
                >
                  Se connecter
                </Link>
              </div>
            )}

            {comments.length === 0 ? (
              <p className="comments-empty">
                Aucun commentaire pour le moment. Soyez le premier à réagir !
              </p>
            ) : (
              <ul className="comment-list">
                {comments.map((comment) => {
                  const authorId = String(comment.author?._id || comment.author || '');
                  const authorName = comment.author?.name || 'Utilisateur';
                  const canDelete =
                    Boolean(user) && (authorId === userId || user.role === 'admin');

                  return (
                    <li key={comment._id} className="comment">
                      <span className="avatar avatar-sm">{getInitials(authorName)}</span>
                      <div className="comment-body">
                        <div className="comment-head">
                          <div>
                            <strong>{authorName}</strong>
                            <span className="comment-date">
                              {formatCommentDate(comment.createdAt)}
                            </span>
                          </div>
                          {canDelete && (
                            <button
                              type="button"
                              className="btn btn-ghost btn-sm comment-delete"
                              onClick={() => handleDeleteComment(comment._id)}
                              disabled={deletingCommentId === comment._id}
                            >
                              {deletingCommentId === comment._id
                                ? 'Suppression…'
                                : 'Supprimer'}
                            </button>
                          )}
                        </div>
                        <p className="comment-text">{comment.text}</p>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </div>

        <aside className="detail-aside">
          <div className="booking-card">
            <div className="booking-date">
              <div className="booking-date-block" aria-hidden="true">
                <strong>{getDayNumber(event.date)}</strong>
                <span>{getMonthLabel(event.date)}</span>
              </div>
              <div className="booking-date-text">
                <span className="booking-label">Date et heure</span>
                <strong>{formatLongDate(event.date)}</strong>
              </div>
            </div>

            <div className="booking-info">
              <span className="booking-label">Lieu</span>
              <p>{event.location}</p>
            </div>

            <div className="booking-info">
              <span className="booking-label">Organisateur</span>
              <p>{getOrganizerName(event)}</p>
            </div>

            <div className="booking-seats">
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

            <div className="booking-actions">
              <button
                type="button"
                className={`btn btn-block btn-lg ${
                  isRegistered ? 'btn-outline' : 'btn-primary'
                }`}
                onClick={onRegistrationClick}
                disabled={registrationDisabled}
              >
                {actionLoading ? 'Traitement…' : registrationLabel}
              </button>
              <button
                type="button"
                className="btn btn-outline btn-block booking-favorite"
                onClick={handleToggleFavorite}
                disabled={favoriteLoading}
              >
                {favoriteLoading
                  ? 'Mise à jour…'
                  : isFavorite
                    ? 'Retirer des favoris'
                    : 'Ajouter aux favoris'}
              </button>
              {!isAuthenticated && (
                <p className="booking-hint">
                  Pas encore de compte ?{' '}
                  <Link
                    to="/register"
                    state={{ from: `/events/${id}` }}
                  >
                    Créez-en un
                  </Link>
                </p>
              )}
              {isAuthenticated && isRegistered && (
                <p className="booking-hint booking-hint-success">
                  Vous êtes inscrit à cet événement.
                </p>
              )}
            </div>

            {isOwner && (
              <div className="booking-manage">
                <Link
                  to={`/events/${event._id}/edit`}
                  className="btn btn-outline btn-block"
                >
                  Modifier l’événement
                </Link>
                <button
                  type="button"
                  className="btn btn-danger-ghost btn-block"
                  onClick={handleDeleteEvent}
                  disabled={deleting}
                >
                  {deleting ? 'Suppression…' : 'Supprimer l’événement'}
                </button>
              </div>
            )}
          </div>

          <p className="booking-note">
            L’inscription est gratuite. Si vous ne pouvez plus venir, pensez à vous
            désinscrire pour libérer votre place.
          </p>
        </aside>
      </div>
    </div>
  );
}
