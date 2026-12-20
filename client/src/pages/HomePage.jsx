import React, { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { eventsApi } from '../api';
import { getErrorMessage } from '../api/http';
import EventCard from '../components/EventCard';
import { EmptyState, ErrorState, Loading } from '../components/States';
import { CATEGORY_OPTIONS } from '../utils/format';

const PAGE_SIZE = 9;

function buildPageNumbers(totalPages, currentPage) {
  if (totalPages <= 1) return [];
  const pages = [];
  const start = Math.max(1, currentPage - 2);
  const end = Math.min(totalPages, currentPage + 2);
  for (let page = start; page <= end; page += 1) {
    pages.push(page);
  }
  return pages;
}

export default function HomePage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const q = searchParams.get('q') || '';
  const category = searchParams.get('category') || '';
  const parsedPage = Number.parseInt(searchParams.get('page') || '1', 10);
  const page = Number.isFinite(parsedPage) && parsedPage > 0 ? parsedPage : 1;

  const [searchInput, setSearchInput] = useState(q);
  const [events, setEvents] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    setSearchInput(q);
  }, [q]);

  const loadEvents = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await eventsApi.list({
        q: q || undefined,
        category: category || undefined,
        page,
        limit: PAGE_SIZE,
      });
      setEvents(data.events || []);
      setPagination(data.pagination || null);
    } catch (loadError) {
      setError(getErrorMessage(loadError));
    } finally {
      setLoading(false);
    }
  }, [q, category, page]);

  useEffect(() => {
    loadEvents();
  }, [loadEvents]);

  const updateParams = (updates) => {
    const next = new URLSearchParams(searchParams);
    Object.entries(updates).forEach(([key, value]) => {
      if (value === '' || value === null || value === undefined) {
        next.delete(key);
      } else {
        next.set(key, String(value));
      }
    });
    setSearchParams(next);
  };

  const handleSearch = (event) => {
    event.preventDefault();
    updateParams({ q: searchInput.trim(), page: 1 });
  };

  const handleCategory = (value) => {
    updateParams({ category: category === value ? '' : value, page: 1 });
  };

  const clearFilters = () => {
    setSearchInput('');
    setSearchParams(new URLSearchParams());
  };

  const hasFilters = Boolean(q || category);
  const total = pagination?.total ?? events.length;
  const totalPages = pagination?.totalPages ?? 0;
  const pageNumbers = buildPageNumbers(totalPages, page);

  return (
    <div className="home-page">
      <section className="hero">
        <div className="container hero-inner">
          <div className="hero-copy">
            <span className="eyebrow">Polytech · Saison 2026–2027</span>
            <h1>
              La vie du campus,
              <br />
              <em>en un coup d’œil.</em>
            </h1>
            <p className="hero-lead">
              Découvrez les tournois, spectacles, ateliers et conférences des clubs
              étudiants. Inscrivez-vous en quelques clics et ne manquez plus rien.
            </p>
            <div className="hero-actions">
              <a href="#evenements" className="btn btn-accent btn-lg">
                Explorer les événements
              </a>
              <Link to="/events/new" className="btn btn-hero-outline btn-lg">
                Publier un événement
              </Link>
            </div>
            <div className="hero-stats">
              <div>
                <strong>{total}</strong>
                <span>événement{total > 1 ? 's' : ''} à venir</span>
              </div>
              <div>
                <strong>4</strong>
                <span>catégories</span>
              </div>
              <div>
                <strong>100%</strong>
                <span>campus</span>
              </div>
            </div>
          </div>

          <div className="hero-art" aria-hidden="true">
            <div className="hero-ticket hero-ticket-back">
              <span className="ticket-kicker">Atelier</span>
              <strong>Robotique</strong>
              <span className="ticket-line" />
              <span className="ticket-date">Salle R3 · 14:00</span>
            </div>
            <div className="hero-ticket">
              <div className="ticket-head">
                <span className="ticket-kicker">À la une</span>
                <span className="ticket-dot" />
              </div>
              <strong>Nuit du théâtre</strong>
              <p>Trois troupes, trois voyages.</p>
              <div className="ticket-footer">
                <span className="ticket-date">Amphi. Ibn Khaldoun</span>
                <span className="ticket-badge">Culture</span>
              </div>
            </div>
            <span className="hero-orbit hero-orbit-one" />
            <span className="hero-orbit hero-orbit-two" />
          </div>
        </div>
      </section>

      <section className="section" id="evenements">
        <div className="container">
          <div className="search-panel">
            <form className="search-bar" onSubmit={handleSearch} role="search">
              <svg className="search-icon" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" aria-hidden="true">
                <circle cx="11" cy="11" r="7" />
                <path d="m20 20-3.2-3.2" />
              </svg>
              <input
                type="search"
                value={searchInput}
                onChange={(event) => setSearchInput(event.target.value)}
                placeholder="Rechercher un événement par titre…"
                aria-label="Rechercher un événement par titre"
              />
              <button type="submit" className="btn btn-primary">
                Rechercher
              </button>
            </form>

            <div className="filters" aria-label="Filtrer par catégorie">
              <button
                type="button"
                className={`filter-pill${category === '' ? ' active' : ''}`}
                onClick={() => updateParams({ category: '', page: 1 })}
              >
                Toutes
              </button>
              {CATEGORY_OPTIONS.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  className={`filter-pill${
                    category === option.value ? ' active' : ''
                  }`}
                  onClick={() => handleCategory(option.value)}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>

          <div className="results-head">
            <div>
              <span className="eyebrow eyebrow-dark">Agenda</span>
              <h2>Événements à venir</h2>
              <p className="results-count">
                {loading
                  ? 'Chargement de l’agenda…'
                  : `${total} événement${total > 1 ? 's' : ''} trouvé${total > 1 ? 's' : ''}`}
                {q && ` pour « ${q} »`}
                {category &&
                  ` · catégorie ${
                    CATEGORY_OPTIONS.find((option) => option.value === category)?.label ||
                    category
                  }`}
              </p>
            </div>
            {hasFilters && (
              <button type="button" className="btn btn-ghost btn-sm" onClick={clearFilters}>
                Réinitialiser les filtres
              </button>
            )}
          </div>

          {loading && <Loading label="Chargement des événements…" />}

          {!loading && error && (
            <ErrorState message={error} onRetry={loadEvents} />
          )}

          {!loading && !error && events.length === 0 && (
            <EmptyState
              title="Aucun événement ne correspond à votre recherche"
              message={
                hasFilters
                  ? 'Essayez un autre mot-clé ou une autre catégorie.'
                  : 'Aucun événement à venir pour le moment. Revenez bientôt !'
              }
              action={
                hasFilters ? (
                  <button type="button" className="btn btn-outline" onClick={clearFilters}>
                    Voir tous les événements
                  </button>
                ) : (
                  <Link to="/events/new" className="btn btn-primary">
                    Publier le premier événement
                  </Link>
                )
              }
            />
          )}

          {!loading && !error && events.length > 0 && (
            <>
              <div className="events-grid">
                {events.map((event) => (
                  <EventCard key={event._id} event={event} />
                ))}
              </div>

              {totalPages > 1 && (
                <nav className="pagination" aria-label="Pagination des événements">
                  <button
                    type="button"
                    className="page-btn"
                    disabled={page <= 1}
                    onClick={() => updateParams({ page: page - 1 })}
                  >
                    Précédent
                  </button>
                  {pageNumbers.map((pageNumber) => (
                    <button
                      key={pageNumber}
                      type="button"
                      className={`page-btn page-number${
                        pageNumber === page ? ' active' : ''
                      }`}
                      aria-current={pageNumber === page ? 'page' : undefined}
                      onClick={() => updateParams({ page: pageNumber })}
                    >
                      {pageNumber}
                    </button>
                  ))}
                  <button
                    type="button"
                    className="page-btn"
                    disabled={page >= totalPages}
                    onClick={() => updateParams({ page: page + 1 })}
                  >
                    Suivant
                  </button>
                </nav>
              )}
            </>
          )}
        </div>
      </section>
    </div>
  );
}
