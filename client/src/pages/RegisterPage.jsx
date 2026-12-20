import React, { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { getErrorMessage } from '../api/http';
import { useAuth } from '../context/AuthContext';

const EMAIL_PATTERN = /^\S+@\S+\.\S+$/;

export default function RegisterPage() {
  const { register, isAuthenticated } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const from = location.state?.from || '/';

  const [form, setForm] = useState({
    name: '',
    email: '',
    field: '',
    password: '',
    confirmPassword: '',
  });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (isAuthenticated) {
    return <Navigate to={from} replace />;
  }

  const updateField = (field) => (event) => {
    setForm((current) => ({ ...current, [field]: event.target.value }));
  };

  const validate = () => {
    if (form.name.trim().length < 2) {
      return 'Le nom doit contenir au moins 2 caractères.';
    }
    if (!EMAIL_PATTERN.test(form.email.trim())) {
      return 'Veuillez saisir une adresse email valide.';
    }
    if (form.password.length < 8) {
      return 'Le mot de passe doit contenir au moins 8 caractères.';
    }
    if (form.password !== form.confirmPassword) {
      return 'Les deux mots de passe ne correspondent pas.';
    }
    return '';
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');

    const validationError = validate();
    if (validationError) {
      setError(validationError);
      return;
    }

    setSubmitting(true);
    try {
      await register({
        name: form.name.trim(),
        email: form.email.trim(),
        field: form.field.trim(),
        password: form.password,
      });
      navigate(from === '/login' ? '/' : from, { replace: true });
    } catch (submitError) {
      setError(getErrorMessage(submitError));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="container auth-grid">
        <aside className="auth-aside auth-aside-accent">
          <span className="eyebrow">Rejoindre la communauté</span>
          <h2>
            Un compte,
            <br />
            <em>tout le campus à portée de main.</em>
          </h2>
          <ul className="auth-benefits">
            <li>Inscription immédiate aux événements des clubs.</li>
            <li>Favoris, commentaires et suivi de vos places.</li>
            <li>Publiez et gérez vos propres événements.</li>
          </ul>
          <div className="auth-aside-note">
            <strong>Déjà membre ?</strong>
            <span>Connectez-vous pour retrouver votre espace.</span>
          </div>
        </aside>

        <div className="auth-card">
          <div className="auth-card-head">
            <span className="eyebrow eyebrow-dark">Inscription</span>
            <h1>Créer un compte étudiant</h1>
            <p>Quelques informations suffisent pour commencer.</p>
          </div>

          {error && (
            <div className="alert alert-error" role="alert">
              {error}
            </div>
          )}

          <form className="auth-form" onSubmit={handleSubmit} noValidate>
            <div className="field">
              <label htmlFor="register-name">Nom complet</label>
              <input
                id="register-name"
                type="text"
                autoComplete="name"
                value={form.name}
                onChange={updateField('name')}
                placeholder="Ex. Sarra Trabelsi"
                minLength={2}
                maxLength={80}
                required
              />
            </div>

            <div className="form-grid">
              <div className="field">
                <label htmlFor="register-email">Adresse email</label>
                <input
                  id="register-email"
                  type="email"
                  autoComplete="email"
                  value={form.email}
                  onChange={updateField('email')}
                  placeholder="prenom.nom@campusevents.tn"
                  required
                />
              </div>
              <div className="field">
                <label htmlFor="register-field">Filière / niveau (optionnel)</label>
                <input
                  id="register-field"
                  type="text"
                  value={form.field}
                  onChange={updateField('field')}
                  placeholder="Ex. MPGL2"
                  maxLength={100}
                />
              </div>
            </div>

            <div className="form-grid">
              <div className="field">
                <label htmlFor="register-password">Mot de passe</label>
                <input
                  id="register-password"
                  type="password"
                  autoComplete="new-password"
                  value={form.password}
                  onChange={updateField('password')}
                  placeholder="8 caractères minimum"
                  minLength={8}
                  required
                />
              </div>
              <div className="field">
                <label htmlFor="register-confirm">Confirmer le mot de passe</label>
                <input
                  id="register-confirm"
                  type="password"
                  autoComplete="new-password"
                  value={form.confirmPassword}
                  onChange={updateField('confirmPassword')}
                  placeholder="Répétez le mot de passe"
                  minLength={8}
                  required
                />
              </div>
            </div>

            <button type="submit" className="btn btn-primary btn-block btn-lg" disabled={submitting}>
              {submitting ? 'Création du compte…' : 'Créer mon compte'}
            </button>
          </form>

          <p className="auth-switch">
            Déjà un compte ? <Link to="/login">Se connecter</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
