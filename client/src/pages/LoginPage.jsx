import React, { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { getErrorMessage } from '../api/http';
import { useAuth } from '../context/AuthContext';

const DEMO_ACCOUNTS = [
  {
    label: 'Étudiant',
    email: 'etudiant@campusevents.tn',
    password: 'Etudiant123!',
  },
  {
    label: 'Organisateur',
    email: 'organisateur@campusevents.tn',
    password: 'Organisateur123!',
  },
  {
    label: 'Administrateur',
    email: 'admin@campusevents.tn',
    password: 'Admin123!',
  },
];

export default function LoginPage() {
  const { login, isAuthenticated } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const from = location.state?.from || '/';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (isAuthenticated) {
    return <Navigate to={from} replace />;
  }

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');

    if (!email.trim() || !password) {
      setError('Veuillez saisir votre email et votre mot de passe.');
      return;
    }

    setSubmitting(true);
    try {
      await login({ email: email.trim(), password });
      navigate(from, { replace: true });
    } catch (submitError) {
      setError(getErrorMessage(submitError));
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemoAccount = (account) => {
    setEmail(account.email);
    setPassword(account.password);
    setError('');
  };

  return (
    <div className="auth-page">
      <div className="container auth-grid">
        <aside className="auth-aside">
          <span className="eyebrow">Bon retour sur le campus</span>
          <h2>
            Retrouvez vos événements,
            <br />
            <em>ne ratez plus une inscription.</em>
          </h2>
          <ul className="auth-benefits">
            <li>Suivez les événements de tous les clubs du campus.</li>
            <li>Inscrivez-vous en un clic et gérez vos places.</li>
            <li>Publiez vos propres événements et suivez les inscrits.</li>
          </ul>
          <div className="auth-aside-note">
            <strong>Nouveau ici ?</strong>
            <span>Créez un compte étudiant en moins d’une minute.</span>
          </div>
        </aside>

        <div className="auth-card">
          <div className="auth-card-head">
            <span className="eyebrow eyebrow-dark">Connexion</span>
            <h1>Accéder à mon espace</h1>
            <p>Entrez vos identifiants pour continuer.</p>
          </div>

          {error && (
            <div className="alert alert-error" role="alert">
              {error}
            </div>
          )}

          <form className="auth-form" onSubmit={handleSubmit} noValidate>
            <div className="field">
              <label htmlFor="login-email">Adresse email</label>
              <input
                id="login-email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="prenom.nom@campusevents.tn"
                required
              />
            </div>
            <div className="field">
              <label htmlFor="login-password">Mot de passe</label>
              <input
                id="login-password"
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="Votre mot de passe"
                required
              />
            </div>

            <button type="submit" className="btn btn-primary btn-block btn-lg" disabled={submitting}>
              {submitting ? 'Connexion…' : 'Se connecter'}
            </button>
          </form>

          <details className="demo-accounts">
            <summary>Comptes de démonstration</summary>
            <p>Cliquez sur un compte pour préremplir le formulaire :</p>
            <div className="demo-account-list">
              {DEMO_ACCOUNTS.map((account) => (
                <button
                  key={account.email}
                  type="button"
                  className="demo-account-btn"
                  onClick={() => fillDemoAccount(account)}
                >
                  <strong>{account.label}</strong>
                  <span>{account.email}</span>
                </button>
              ))}
            </div>
          </details>

          <p className="auth-switch">
            Pas encore de compte ? <Link to="/register">Créer un compte étudiant</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
