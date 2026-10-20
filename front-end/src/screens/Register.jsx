import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import axiosInstance from "../api/axios";
import { APP_NAME } from "../config/config";
import "./login.css";
import "./auth-extra.css";

const MIN_PASSWORD_LENGTH = 8;

const Register = () => {
  useEffect(() => {
    document.title = `Créer un compte | ${APP_NAME}`;
  }, []);

  const navigate = useNavigate();
  const [form, setForm] = useState({
    nomUtilisateur: "",
    email: "",
    motDePasse: "",
    confirmation: "",
  });
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    setForm((current) => ({ ...current, [e.target.name]: e.target.value }));
    setErrorMessage("");
  };

  const validate = () => {
    if (form.motDePasse.length < MIN_PASSWORD_LENGTH) {
      return `Le mot de passe doit contenir au moins ${MIN_PASSWORD_LENGTH} caractères.`;
    }
    if (form.motDePasse !== form.confirmation) {
      return "Les deux mots de passe ne correspondent pas.";
    }
    return "";
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage("");

    const validationError = validate();
    if (validationError) {
      setErrorMessage(validationError);
      return;
    }

    setLoading(true);
    try {
      await axiosInstance.post("/auth/register", {
        nomUtilisateur: form.nomUtilisateur.trim(),
        email: form.email.trim(),
        motDePasse: form.motDePasse,
      });

      setSuccessMessage("Compte créé. Redirection vers la connexion…");
      setTimeout(() => navigate("/login"), 1500);
    } catch (error) {
      if (error.response?.status === 409) {
        setErrorMessage("Un compte existe déjà avec cette adresse e-mail.");
      } else if (error.response?.status === 400) {
        setErrorMessage(
          error.response?.data?.message || "Les informations saisies sont invalides."
        );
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
        <h1 className="login-title">Créer un compte</h1>
        <p className="login-subtitle">Renseignez vos informations pour commencer</p>

        <form className="login-form" onSubmit={handleSubmit}>
          {errorMessage && <div className="login-error">{errorMessage}</div>}
          {successMessage && <div className="login-success">{successMessage}</div>}

          <div className="login-field">
            <label className="login-label" htmlFor="nomUtilisateur">Nom d'utilisateur</label>
            <input
              id="nomUtilisateur"
              name="nomUtilisateur"
              type="text"
              className="login-input"
              value={form.nomUtilisateur}
              onChange={handleChange}
              autoComplete="username"
              required
            />
          </div>

          <div className="login-field">
            <label className="login-label" htmlFor="email">Adresse e-mail</label>
            <input
              id="email"
              name="email"
              type="email"
              className="login-input"
              value={form.email}
              onChange={handleChange}
              autoComplete="email"
              required
            />
          </div>

          <div className="login-field">
            <label className="login-label" htmlFor="motDePasse">Mot de passe</label>
            <input
              id="motDePasse"
              name="motDePasse"
              type="password"
              className="login-input"
              value={form.motDePasse}
              onChange={handleChange}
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
              name="confirmation"
              type="password"
              className="login-input"
              value={form.confirmation}
              onChange={handleChange}
              autoComplete="new-password"
              required
            />
          </div>

          <button
            type="submit"
            className="login-button"
            disabled={loading || Boolean(successMessage)}
          >
            {loading ? "Création en cours…" : "Créer mon compte"}
          </button>
        </form>

        <p className="login-footer">
          Vous avez déjà un compte ?{" "}
          <Link to="/login" className="login-link">Se connecter</Link>
        </p>
      </div>
    </div>
  );
};

export default Register;
