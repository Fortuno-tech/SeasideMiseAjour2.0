import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import authService from "../services/authService";
import { APP_NAME } from "../config/config";
import "./authForms.css";

const ResetPassword = () => {
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token");

  const [nouveauMotDePasse, setNouveauMotDePasse] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    document.title = `Réinitialisation du mot de passe | ${APP_NAME}`;
  }, []);

  /**
   * Validation locale avant envoi au backend.
   * Vérifie la présence du token, les champs obligatoires,
   * la longueur minimale (6 caractères, cohérent avec @Size(min=6) du DTO)
   * et la correspondance des deux mots de passe.
   */
  const validate = () => {
    if (!token) {
      return "Lien de réinitialisation invalide — aucun token fourni.";
    }

    if (!nouveauMotDePasse.trim()) {
      return "Le nouveau mot de passe est obligatoire.";
    }

    if (nouveauMotDePasse.length < 6) {
      return "Le mot de passe doit faire au moins 6 caractères.";
    }

    if (!confirmation.trim()) {
      return "La confirmation du mot de passe est obligatoire.";
    }

    if (nouveauMotDePasse !== confirmation) {
      return "La confirmation ne correspond pas au nouveau mot de passe.";
    }

    return "";
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (loading) return;

    setError("");
    setMessage("");

    const validationError = validate();
    if (validationError) {
      setError(validationError);
      return;
    }

    setLoading(true);
    try {
      const response = await authService.resetPassword({
        token,
        nouveauMotDePasse,
        confirmation,
      });
      setMessage(
        response?.message ||
          "Mot de passe réinitialisé avec succès — vous pouvez vous connecter."
      );
      setNouveauMotDePasse("");
      setConfirmation("");
    } catch (err) {
      // Erreurs de validation Spring (@Valid)
      const validationErrors = err?.response?.data;
      if (validationErrors?.nouveauMotDePasse) {
        setError(validationErrors.nouveauMotDePasse);
        return;
      }
      if (validationErrors?.confirmation) {
        setError(validationErrors.confirmation);
        return;
      }
      if (validationErrors?.token) {
        setError(validationErrors.token);
        return;
      }

      // Erreurs métier du backend (RuntimeException)
      setError(
        err?.response?.data?.message ||
          err?.response?.data?.error ||
          "Impossible de réinitialiser le mot de passe."
      );
    } finally {
      setLoading(false);
    }
  };

  // ── Token absent dans l'URL ──────────────────────────────
  if (!token) {
    return (
      <div className="auth-page">
        <div className="auth-card">
          <h1 className="auth-title">Lien invalide</h1>
          <p className="auth-subtitle">
            Ce lien de réinitialisation est invalide ou incomplet.
          </p>
          <div className="auth-footer">
            <Link to="/forgot-password">Demander un nouveau lien</Link>
          </div>
        </div>
      </div>
    );
  }

  // ── Formulaire de réinitialisation ───────────────────────
  return (
    <div className="auth-page">
      <div className="auth-card">
        <h1 className="auth-title">Nouveau mot de passe</h1>
        <p className="auth-subtitle">
          Saisissez votre nouveau mot de passe ci-dessous.
        </p>

        {error && (
          <div className="auth-error-message" role="alert">
            {error}
          </div>
        )}

        {message && (
          <div className="auth-success-message" role="status">
            {message}
          </div>
        )}

        {!message ? (
          <form className="auth-form" onSubmit={handleSubmit}>
            <div className="auth-field">
              <label className="auth-label" htmlFor="reset-new-password">
                Nouveau mot de passe
              </label>
              <input
                id="reset-new-password"
                type="password"
                className="auth-input"
                placeholder="Minimum 6 caractères"
                value={nouveauMotDePasse}
                onChange={(event) => {
                  setNouveauMotDePasse(event.target.value);
                  setError("");
                }}
                disabled={loading}
                required
                autoComplete="new-password"
                minLength={6}
                maxLength={128}
                autoFocus
              />
            </div>

            <div className="auth-field">
              <label className="auth-label" htmlFor="reset-confirmation">
                Confirmer le mot de passe
              </label>
              <input
                id="reset-confirmation"
                type="password"
                className="auth-input"
                placeholder="Retapez le mot de passe"
                value={confirmation}
                onChange={(event) => {
                  setConfirmation(event.target.value);
                  setError("");
                }}
                disabled={loading}
                required
                autoComplete="new-password"
                minLength={6}
                maxLength={128}
              />
            </div>

            <button type="submit" className="auth-button" disabled={loading}>
              {loading ? "Réinitialisation en cours..." : "Réinitialiser le mot de passe"}
            </button>
          </form>
        ) : (
          <div className="auth-footer">
            <Link to="/login">Se connecter</Link>
          </div>
        )}

        {!message && (
          <div className="auth-footer">
            <Link to="/login">Retour à la connexion</Link>
          </div>
        )}
      </div>
    </div>
  );
};

export default ResetPassword;
