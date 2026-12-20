import React, { useEffect, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { getInitials } from '../utils/format';

function navClass({ isActive }) {
  return `nav-link${isActive ? ' active' : ''}`;
}

export default function Header() {
  const { user, isAuthenticated, logout } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname]);

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <header className="site-header">
      <div className="container header-inner">
        <Link to="/" className="brand" aria-label="CampusEvents — accueil">
          <span className="brand-mark" aria-hidden="true">
            <span className="brand-mark-dot" />
          </span>
          <span className="brand-text">
            Campus<strong>Events</strong>
          </span>
        </Link>

        <nav
          className={`nav-links${menuOpen ? ' open' : ''}`}
          aria-label="Navigation principale"
        >
          <NavLink to="/" end className={navClass}>
            Accueil
          </NavLink>
          {isAuthenticated && (
            <>
              <NavLink to="/me/registrations" className={navClass}>
                Mes inscriptions
              </NavLink>
              <NavLink to="/me/events" className={navClass}>
                Mes événements
              </NavLink>
              <NavLink to="/me/favorites" className={navClass}>
                Favoris
              </NavLink>
              <NavLink to="/profile" className={`nav-link nav-link-mobile${location.pathname === '/profile' ? ' active' : ''}`}>
                Mon profil
              </NavLink>
              <NavLink to="/events/new" className={navClass}>
                Publier
              </NavLink>
            </>
          )}
        </nav>

        <div className="header-actions">
          {isAuthenticated ? (
            <>
              <Link to="/profile" className="user-chip" title="Mon profil">
                <span className="avatar avatar-sm">{getInitials(user?.name)}</span>
                <span className="user-chip-text">
                  <span className="user-chip-name">
                    {user?.name?.split(' ')[0] || 'Profil'}
                  </span>
                  <span className="user-chip-role">
                    {user?.role === 'admin' ? 'Administrateur' : 'Étudiant'}
                  </span>
                </span>
              </Link>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={handleLogout}
              >
                Déconnexion
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="btn btn-ghost btn-sm">
                Se connecter
              </Link>
              <Link to="/register" className="btn btn-primary btn-sm">
                Créer un compte
              </Link>
            </>
          )}
        </div>

        <button
          type="button"
          className={`mobile-toggle${menuOpen ? ' open' : ''}`}
          aria-label={menuOpen ? 'Fermer le menu' : 'Ouvrir le menu'}
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen((current) => !current)}
        >
          <span />
          <span />
          <span />
        </button>
      </div>
    </header>
  );
}
