import { useState, useEffect } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import axiosInstance from "../api/axios";
import { APP_NAME } from "../config/config";
import "./login.css";
import "./auth-extra.css";

const MIN_PASSWORD_LENGTH = 8;

// Le lien reçu par e-mail doit pointer vers : /reset-password?token=XXXX
const ResetPassword = () => {
  useEffect(() => {
    document.title = `Nouveau mot de passe | ${APP_NAME}`;
  }, []);

  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token");

  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [loading, setLoading] = useState(false);

  if (!token) {
    return (
      <div className="login-page">
        <div className="login-card">
          <h1 className="login-title">Lien invalide</h1>
          <p className="login-subtitle">
            Ce lien de réinitialisation est incomplet ou a expiré.
          </p>
          <p className="login-footer">
            <Link to="/forgot-password" className="login-link">
              Demander un nouveau lien
            </Link>
          </p>
        </div>
      </div>
    );
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage("");

    if (password.length < MIN_PASSWORD_LENGTH) {
      setErrorMessage(`Le mot de passe doit contenir au moins ${MIN_PASSWORD_LENGTH} caractères.`);
      return;
    }
    if (password !== confirmation) {
      setErrorMessage("Les deux mots de passe ne correspondent pas.");
      return;
    }

    setLoading(true);
    try {
      await axiosInstance.post("/auth/reset-password", {
        token,
        nouveauMotDePasse: password,
      });

      setSuccessMessage("Mot de passe modifié. Redirection vers la connexion…");
      setTimeout(() => navigate("/login"), 1500);
    } catch (error) {
      if (error.response?.status === 400 || error.response?.status === 410) {
        setErrorMessage("Ce lien est invalide ou a expiré. Demandez-en un nouveau.");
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
        <h1 className="login-title">Nouveau mot de passe</h1>
        <p className="login-subtitle">Choisissez un nouveau mot de passe pour votre compte</p>

        <form className="login-form" onSubmit={handleSubmit}>
          {errorMessage && <div className="login-error">{errorMessage}</div>}
          {successMessage && <div className="login-success">{successMessage}</div>}

          <div className="login-field">
            <label className="login-label" htmlFor="password">Nouveau mot de passe</label>
            <input
              id="password"
              type="password"
              className="login-input"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                setErrorMessage("");
              }}
              autoComplete="new-password"
              minLength={MIN_PASSWORD_LENGTH}
              required
            />
            <p className="login-hint">{MIN_PASSWORD_LENGTH} caractères minimum.</p>
          </div>

          <div className="login-field">
            <label className="login-label" htmlFor="confirmation">Confirmer le mot de passe</label>
            <input
              id="confirmation"
              type="password"
              className="login-input"
              value={confirmation}
              onChange={(e) => {
                setConfirmation(e.target.value);
                setErrorMessage("");
              }}
              autoComplete="new-password"
              required
            />
          </div>

          <button
            type="submit"
            className="login-button"
            disabled={loading || Boolean(successMessage)}
          >
            {loading ? "Enregistrement…" : "Enregistrer le mot de passe"}
          </button>
        </form>
      </div>
    </div>
  );
};

export default ResetPassword;
