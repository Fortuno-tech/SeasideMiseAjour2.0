import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import axiosInstance from "../api/axios";
import { APP_NAME } from "../config/config";
import "./login.css";
import "./auth-extra.css";

const ForgotPassword = () => {
  useEffect(() => {
    document.title = `Mot de passe oublié | ${APP_NAME}`;
  }, []);

  const [email, setEmail] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage("");
    setSuccessMessage("");
    setLoading(true);

    try {
      await axiosInstance.post("/auth/forgot-password", { email: email.trim() });

      // Message volontairement neutre : on ne révèle pas si l'adresse existe.
      setSuccessMessage(
        "Si un compte existe avec cette adresse, un e-mail contenant un lien de réinitialisation vient d'être envoyé."
      );
      setEmail("");
    } catch (error) {
      if (error.response?.status === 429) {
        setErrorMessage("Trop de tentatives. Réessayez dans quelques minutes.");
      } else {
        setErrorMessage("Une erreur est survenue. Veuillez réessayer.");
      }
      console.error(error.response?.data || error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-page">
      <div className="login-card">
        <h1 className="login-title">Mot de passe oublié</h1>
        <p className="login-subtitle">
          Saisissez votre adresse e-mail pour recevoir un lien de réinitialisation
        </p>

        <form className="login-form" onSubmit={handleSubmit}>
          {errorMessage && <div className="login-error">{errorMessage}</div>}
          {successMessage && <div className="login-success">{successMessage}</div>}

          <div className="login-field">
            <label className="login-label" htmlFor="email">Adresse e-mail</label>
            <input
              id="email"
              type="email"
              className="login-input"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                setErrorMessage("");
              }}
              autoComplete="email"
              required
            />
          </div>

          <button type="submit" className="login-button" disabled={loading}>
            {loading ? "Envoi en cours…" : "Envoyer le lien"}
          </button>
        </form>

        <p className="login-footer">
          <Link to="/login" className="login-link">Retour à la connexion</Link>
        </p>
      </div>
    </div>
  );
};

export default ForgotPassword;
