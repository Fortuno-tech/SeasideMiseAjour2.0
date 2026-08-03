import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import authService from "../services/authService";
import { APP_NAME } from "../config/config";
import "./authForms.css";

const SUCCESS_MESSAGE =
  "Si un compte existe pour cette adresse, un lien de reinitialisation a ete envoye.";

const ForgotPassword = () => {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    document.title = `Mot de passe oublié | ${APP_NAME}`;
  }, []);

  const validateEmail = (value) => {
    if (!value.trim()) {
      return "L'adresse e-mail est obligatoire.";
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
      return "Format d'adresse e-mail invalide.";
    }

    return "";
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (loading) return;

    setError("");
    setMessage("");

    const validationError = validateEmail(email);
    if (validationError) {
      setError(validationError);
      return;
    }

    setLoading(true);
    try {
      await authService.forgotPassword(email.trim());
      setMessage(
        SUCCESS_MESSAGE ||
          "Si un compte existe pour cette adresse, un lien de réinitialisation a été envoyé."
      );
      setEmail("");
    } catch (err) {
      const validationMessage = err?.response?.data?.email;
      if (validationMessage) {
        setError(validationMessage);
        return;
      }

      setError(
        err?.response?.data?.message ||
          err?.response?.data?.error ||
          "Impossible d'envoyer la demande de réinitialisation."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card">
        <h1 className="auth-title">Mot de passe oublié</h1>
        <p className="auth-subtitle">
          Entrez votre adresse e-mail pour recevoir un lien de réinitialisation.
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

        <form className="auth-form" onSubmit={handleSubmit}>
          <div className="auth-field">
            <label className="auth-label" htmlFor="forgot-email">
              Adresse e-mail
            </label>
            <input
              id="forgot-email"
              type="email"
              className="auth-input"
              placeholder="exemple@domaine.com"
              value={email}
              onChange={(event) => {
                setEmail(event.target.value);
                setError("");
                setMessage("");
              }}
              disabled={loading}
              required
              autoComplete="email"
              inputMode="email"
              maxLength={254}
              autoFocus
            />
          </div>

          <button type="submit" className="auth-button" disabled={loading}>
            {loading ? "Envoi en cours..." : "Envoyer le lien"}
          </button>
        </form>

        <div className="auth-footer">
          Vous vous souvenez du mot de passe ? <Link to="/login">Se connecter</Link>
        </div>
      </div>
    </div>
  );
};

export default ForgotPassword;
