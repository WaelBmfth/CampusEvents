import React from 'react';
import { Link } from 'react-router-dom';

export default function Footer() {
  return (
    <footer className="site-footer">
      <div className="container footer-inner">
        <div className="footer-brand">
          <span className="brand-text">
            Campus<strong>Events</strong>
          </span>
          <p>La vie des clubs et des événements étudiants, au même endroit.</p>
        </div>
        <div className="footer-links">
          <Link to="/">Tous les événements</Link>
          <Link to="/events/new">Publier un événement</Link>
          <Link to="/me/registrations">Mes inscriptions</Link>
        </div>
        <p className="footer-note">
          Mini-projet Technologies Web Avancées — Polytech, MPGL2
        </p>
      </div>
    </footer>
  );
}
