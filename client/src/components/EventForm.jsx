import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { CATEGORY_OPTIONS, isFutureDateInput, resolveImageUrl, toDatetimeLocal } from '../utils/format';

const EMPTY_VALUES = {
  title: '',
  description: '',
  club: '',
  category: 'sport',
  date: '',
  location: '',
  capacity: '',
};

const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];

function buildInitialState(initialValues) {
  return {
    ...EMPTY_VALUES,
    ...(initialValues || {}),
    date: initialValues?.date ? toDatetimeLocal(initialValues.date) : '',
    capacity:
      initialValues?.capacity !== undefined ? String(initialValues.capacity) : '',
  };
}

export default function EventForm({
  initialValues,
  onSubmit,
  submitLabel = 'Publier l’événement',
  cancelTo = '/',
  loading = false,
  error = '',
}) {
  const [values, setValues] = useState(() => buildInitialState(initialValues));
  const [imageFile, setImageFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(() =>
    initialValues?.image ? resolveImageUrl(initialValues.image) : ''
  );
  const [localErrors, setLocalErrors] = useState([]);
  const [fileError, setFileError] = useState('');
  const fileInputRef = useRef(null);

  useEffect(() => {
    if (!imageFile) return undefined;
    const objectUrl = URL.createObjectURL(imageFile);
    setPreviewUrl(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [imageFile]);

  const updateField = (field) => (event) => {
    const { value } = event.target;
    setValues((current) => ({ ...current, [field]: value }));
  };

  const resetPreviewToInitial = () => {
    setPreviewUrl(initialValues?.image ? resolveImageUrl(initialValues.image) : '');
  };

  const handleFileChange = (event) => {
    const file = event.target.files?.[0] || null;

    if (!file) {
      setFileError('');
      return;
    }

    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      setFileError(
        'Le fichier sélectionné doit être une image (JPG, PNG, WEBP ou GIF).'
      );
      setImageFile(null);
      resetPreviewToInitial();
      event.target.value = '';
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setFileError('L’affiche ne doit pas dépasser 5 Mo.');
      setImageFile(null);
      resetPreviewToInitial();
      event.target.value = '';
      return;
    }

    setFileError('');
    setImageFile(file);
  };

  const clearSelectedFile = () => {
    setFileError('');
    setImageFile(null);
    resetPreviewToInitial();
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const validate = () => {
    const errors = [];
    const title = values.title.trim();
    const description = values.description.trim();
    const club = values.club.trim();
    const location = values.location.trim();
    const capacity = Number(values.capacity);

    if (title.length < 3 || title.length > 100) {
      errors.push('Le titre doit contenir entre 3 et 100 caractères.');
    }
    if (!description) {
      errors.push('La description est requise.');
    }
    if (!club) {
      errors.push('Le club organisateur est requis.');
    }
    if (!location) {
      errors.push('Le lieu est requis.');
    }
    if (!Number.isInteger(capacity) || capacity < 1) {
      errors.push('La capacité doit être un entier supérieur ou égal à 1.');
    }
    if (!values.date) {
      errors.push('La date et l’heure sont requises.');
    } else if (!isFutureDateInput(values.date)) {
      errors.push('La date doit être postérieure à maintenant.');
    }

    return errors;
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    const errors = validate();

    if (fileError || errors.length > 0) {
      setLocalErrors(errors);
      return;
    }

    setLocalErrors([]);
    onSubmit(
      {
        title: values.title.trim(),
        description: values.description.trim(),
        club: values.club.trim(),
        category: values.category,
        date: new Date(values.date).toISOString(),
        location: values.location.trim(),
        capacity: Number(values.capacity),
      },
      imageFile
    );
  };

  const allErrors =
    fileError || localErrors.length > 0
      ? [fileError, ...localErrors].filter(Boolean)
      : error
        ? [error]
        : [];

  return (
    <form className="event-form" onSubmit={handleSubmit} noValidate>
      {allErrors.length > 0 && (
        <div className="form-error" role="alert">
          <strong>Veuillez corriger les points suivants :</strong>
          <ul>
            {allErrors.map((message) => (
              <li key={message}>{message}</li>
            ))}
          </ul>
        </div>
      )}

      <div className="field">
        <label htmlFor="event-title">Titre de l’événement</label>
        <input
          id="event-title"
          name="title"
          type="text"
          value={values.title}
          onChange={updateField('title')}
          placeholder="Ex. Hackathon IA & campus durable"
          minLength={3}
          maxLength={100}
          required
        />
        <span className="form-help">{values.title.length}/100 caractères</span>
      </div>

      <div className="field">
        <label htmlFor="event-description">Description</label>
        <textarea
          id="event-description"
          name="description"
          rows={5}
          value={values.description}
          onChange={updateField('description')}
          placeholder="Présentez le programme, le public visé et les informations pratiques…"
          required
        />
      </div>

      <div className="form-grid">
        <div className="field">
          <label htmlFor="event-club">Club organisateur</label>
          <input
            id="event-club"
            name="club"
            type="text"
            value={values.club}
            onChange={updateField('club')}
            placeholder="Ex. Club Informatique"
            required
          />
        </div>

        <div className="field">
          <label htmlFor="event-category">Catégorie</label>
          <select
            id="event-category"
            name="category"
            value={values.category}
            onChange={updateField('category')}
          >
            {CATEGORY_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="form-grid">
        <div className="field">
          <label htmlFor="event-date">Date et heure</label>
          <input
            id="event-date"
            name="date"
            type="datetime-local"
            value={values.date}
            onChange={updateField('date')}
            required
          />
        </div>

        <div className="field">
          <label htmlFor="event-capacity">Capacité (nombre de places)</label>
          <input
            id="event-capacity"
            name="capacity"
            type="number"
            min={1}
            step={1}
            value={values.capacity}
            onChange={updateField('capacity')}
            placeholder="Ex. 50"
            required
          />
        </div>
      </div>

      <div className="field">
        <label htmlFor="event-location">Lieu</label>
        <input
          id="event-location"
          name="location"
          type="text"
          value={values.location}
          onChange={updateField('location')}
          placeholder="Ex. Amphithéâtre Ibn Khaldoun"
          required
        />
      </div>

      <div className="field">
        <label htmlFor="event-image">Affiche de l’événement (optionnel)</label>
        <input
          id="event-image"
          name="image"
          type="file"
          accept="image/png,image/jpeg,image/webp,image/gif"
          onChange={handleFileChange}
          ref={fileInputRef}
          className="file-input"
        />
        <span className="form-help">
          JPG, PNG, WEBP ou GIF — 5 Mo maximum. L’affiche apparaît dans la liste et le détail.
        </span>

        {(previewUrl || fileError) && (
          <div className="form-preview">
            {previewUrl && <img src={previewUrl} alt="Aperçu de l’affiche" />}
            {(imageFile || fileError) && (
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={clearSelectedFile}
              >
                {imageFile
                  ? 'Retirer la nouvelle image'
                  : 'Ignorer le fichier sélectionné'}
              </button>
            )}
          </div>
        )}
      </div>

      <div className="form-actions">
        <Link to={cancelTo} className="btn btn-ghost">
          Annuler
        </Link>
        <button type="submit" className="btn btn-primary" disabled={loading}>
          {loading ? 'Enregistrement…' : submitLabel}
        </button>
      </div>
    </form>
  );
}
