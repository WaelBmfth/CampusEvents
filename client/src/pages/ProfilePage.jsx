import React, { useState } from 'react';
import { profileApi } from '../api';
import { getErrorMessage } from '../api/http';
import { useAuth } from '../context/AuthContext';
import { getInitials } from '../utils/format';

export default function ProfilePage() {
  const { user, updateUser } = useAuth();

  const [form, setForm] = useState({
    name: user?.name || '',
    field: user?.field || '',
    currentPassword: '',
    password: '',
    confirmPassword: '',
  });
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const updateField = (field) => (event) => {
    setForm((current) => ({ ...current, [field]: event.target.value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setSuccess('');

    const name = form.name.trim();
    const fieldValue = form.field.trim();

    if (name.length < 2 || name.length > 80) {
      setError('Le nom doit contenir entre 2 et 80 caractères.');
      return;
    }

    const payload = { name, field: fieldValue };

    if (form.password) {
      if (!form.currentPassword) {
        setError('Saisissez votre mot de passe actuel pour changer de mot de passe.');
        return;
      }
      if (form.password.length < 8) {
        setError('Le nouveau mot de passe doit contenir au moins 8 caractères.');
        return;
      }
      if (form.password !== form.confirmPassword) {
        setError('Les deux nouveaux mots de passe ne correspondent pas.');
        return;
      }
      payload.password = form.password;
      payload.currentPassword = form.currentPassword;
    }

    setSubmitting(true);
    try {
      const updated = await profileApi.update(payload);
      updateUser(updated);
      setForm({
        name: updated.name || '',
        field: updated.field || '',
        currentPassword: '',
        password: '',
        confirmPassword: '',
      });
      setSuccess('Profil mis à jour avec succès.');
    } catch (submitError) {
      setError(getErrorMessage(submitError));
    } finally {
      setSubmitting(false);
    }
  };

  if (!user) {
    return null;
  }

  const roleLabel = user.role === 'admin' ? 'Administrateur' : 'Étudiant';
  const memberSince = user.createdAt
    ? new Intl.DateTimeFormat('fr-FR', { month: 'long', year: 'numeric' }).format(
        new Date(user.createdAt)
      )
    : '';

  return (
    <div className="container page profile-page">
      <div className="page-head">
        <div>
          <span className="eyebrow eyebrow-dark">Mon compte</span>
          <h1>Mon profil</h1>
          <p>Consultez vos informations et mettez-les à jour à tout moment.</p>
        </div>
      </div>

      <div className="profile-grid">
        <aside className="profile-card">
          <span className="avatar avatar-lg">{getInitials(user.name)}</span>
          <h2>{user.name}</h2>
          <p className="profile-email">{user.email}</p>
          <div className="profile-badges">
            <span className="badge badge-role">{roleLabel}</span>
            {user.field && <span className="badge badge-field">{user.field}</span>}
          </div>
          <dl className="profile-meta">
            <div>
              <dt>Rôle</dt>
              <dd>{roleLabel}</dd>
            </div>
            {user.field && (
              <div>
                <dt>Filière</dt>
                <dd>{user.field}</dd>
              </div>
            )}
            {memberSince && (
              <div>
                <dt>Membre depuis</dt>
                <dd>{memberSince}</dd>
              </div>
            )}
          </dl>
        </aside>

        <div className="form-panel profile-form">
          {error && (
            <div className="alert alert-error" role="alert">
              {error}
            </div>
          )}
          {success && (
            <div className="alert alert-success" role="status">
              {success}
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate>
            <div className="form-section">
              <h2>Informations personnelles</h2>
              <p className="form-section-lead">
                Ces informations apparaissent auprès de vos inscriptions et événements.
              </p>

              <div className="form-grid">
                <div className="field">
                  <label htmlFor="profile-name">Nom complet</label>
                  <input
                    id="profile-name"
                    type="text"
                    value={form.name}
                    onChange={updateField('name')}
                    minLength={2}
                    maxLength={80}
                    required
                  />
                </div>
                <div className="field">
                  <label htmlFor="profile-field">Filière / niveau</label>
                  <input
                    id="profile-field"
                    type="text"
                    value={form.field}
                    onChange={updateField('field')}
                    placeholder="Ex. MPGL2"
                    maxLength={100}
                  />
                </div>
              </div>

              <div className="field">
                <label htmlFor="profile-email">Adresse email</label>
                <input id="profile-email" type="email" value={user.email} disabled readOnly />
                <span className="form-help">
                  L’adresse email ne peut pas être modifiée depuis cet écran.
                </span>
              </div>
            </div>

            <div className="form-section">
              <h2>Changer de mot de passe</h2>
              <p className="form-section-lead">
                Laissez ces champs vides si vous ne souhaitez pas modifier votre mot de passe.
              </p>

              <div className="field">
                <label htmlFor="profile-current-password">Mot de passe actuel</label>
                <input
                  id="profile-current-password"
                  type="password"
                  autoComplete="current-password"
                  value={form.currentPassword}
                  onChange={updateField('currentPassword')}
                  placeholder="Requis pour changer de mot de passe"
                />
              </div>

              <div className="form-grid">
                <div className="field">
                  <label htmlFor="profile-password">Nouveau mot de passe</label>
                  <input
                    id="profile-password"
                    type="password"
                    autoComplete="new-password"
                    value={form.password}
                    onChange={updateField('password')}
                    placeholder="8 caractères minimum"
                    minLength={8}
                  />
                </div>
                <div className="field">
                  <label htmlFor="profile-confirm-password">
                    Confirmer le nouveau mot de passe
                  </label>
                  <input
                    id="profile-confirm-password"
                    type="password"
                    autoComplete="new-password"
                    value={form.confirmPassword}
                    onChange={updateField('confirmPassword')}
                    placeholder="Répétez le nouveau mot de passe"
                    minLength={8}
                  />
                </div>
              </div>
            </div>

            <div className="form-actions">
              <button type="submit" className="btn btn-primary btn-lg" disabled={submitting}>
                {submitting ? 'Enregistrement…' : 'Enregistrer les modifications'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
