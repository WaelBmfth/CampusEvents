import React from 'react';
import { Link } from 'react-router-dom';

export default function NotFoundPage() {
  return (
    <div className="container not-found">
      <span className="not-found-code">404</span>
      <h1>Cette page n’existe pas</h1>
      <p>
        La page que vous cherchez a peut-être été déplacée, ou l’adresse comporte une
        erreur. Retournez à l’accueil pour retrouver les événements du campus.
      </p>
      <div className="not-found-actions">
        <Link to="/" className="btn btn-primary btn-lg">
          Retour à l’accueil
        </Link>
        <Link to="/events/new" className="btn btn-outline btn-lg">
          Publier un événement
        </Link>
      </div>
    </div>
  );
}
