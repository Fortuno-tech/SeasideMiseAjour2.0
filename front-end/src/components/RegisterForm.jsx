import { useState } from "react";

const RegisterForm = ({ email, onSubmit, loading = false }) => {
  const [formData, setFormData] = useState({
    nomUtilisateur: "",
    motDePasse: "",
    confirmPassword: "",
    role: "CLIENT",
  });
  const [validationError, setValidationError] = useState("");

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
    setValidationError("");
  };

  const validateForm = () => {
    const { nomUtilisateur, motDePasse, confirmPassword } = formData;

    if (!nomUtilisateur || nomUtilisateur.trim().length < 3) {
      return "Le nom d'utilisateur doit contenir au moins 3 caractères.";
    }
    if (nomUtilisateur.length > 50) {
      return "Le nom d'utilisateur ne doit pas dépasser 50 caractères.";
    }
    if (!motDePasse || motDePasse.length < 6) {
      return "Le mot de passe doit contenir au moins 6 caractères.";
    }
    if (motDePasse !== confirmPassword) {
      return "Les mots de passe ne correspondent pas.";
    }
    return "";
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const error = validateForm();
    if (error) {
      setValidationError(error);
      return;
    }
    setValidationError("");
    onSubmit({
      nomUtilisateur: formData.nomUtilisateur,
      email, // Fourni par l'étape précédente, garanti vérifié
      motDePasse: formData.motDePasse,
      role: formData.role,
    });
  };

  return (
    <form className="auth-form" onSubmit={handleSubmit}>
      {validationError && (
        <div className="auth-error-message" role="alert">
          {validationError}
        </div>
      )}

      {/* Champ E-mail (lecture seule, vérifié) */}
      <div className="auth-field">
        <label className="auth-label" htmlFor="register-email">
          Adresse e-mail (vérifiée)
        </label>
        <input
          id="register-email"
          type="email"
          className="auth-input readonly"
          value={email}
          readOnly
          disabled
        />
      </div>

      {/* Nom d'utilisateur */}
      <div className="auth-field">
        <label className="auth-label" htmlFor="nomUtilisateur">
          Nom d'utilisateur
        </label>
        <input
          id="nomUtilisateur"
          name="nomUtilisateur"
          type="text"
          className="auth-input"
          placeholder="Ex: jean_dupont"
          value={formData.nomUtilisateur}
          onChange={handleChange}
          disabled={loading}
          required
          autoComplete="username"
        />
        <span className="auth-help-text">Entre 3 et 50 caractères.</span>
      </div>

      {/* Choix du rôle */}
      <div className="auth-field">
        <label className="auth-label" htmlFor="role">
          Rôle de l'utilisateur
        </label>
        <select
          id="role"
          name="role"
          className="auth-input auth-select"
          value={formData.role}
          onChange={handleChange}
          disabled={loading}
          required
        >
          <option value="CLIENT">Client</option>
          <option value="COMPTOIRE">Comptoir</option>
          <option value="ADMIN">Administrateur</option>
        </select>
      </div>

      {/* Mot de passe */}
      <div className="auth-field">
        <label className="auth-label" htmlFor="motDePasse">
          Mot de passe
        </label>
        <input
          id="motDePasse"
          name="motDePasse"
          type="password"
          className="auth-input"
          placeholder="••••••••"
          value={formData.motDePasse}
          onChange={handleChange}
          disabled={loading}
          required
          autoComplete="new-password"
        />
        <span className="auth-help-text">6 caractères minimum.</span>
      </div>

      {/* Confirmation du mot de passe */}
      <div className="auth-field">
        <label className="auth-label" htmlFor="confirmPassword">
          Confirmer le mot de passe
        </label>
        <input
          id="confirmPassword"
          name="confirmPassword"
          type="password"
          className="auth-input"
          placeholder="••••••••"
          value={formData.confirmPassword}
          onChange={handleChange}
          disabled={loading}
          required
          autoComplete="new-password"
        />
      </div>

      <button
        type="submit"
        className="auth-button"
        disabled={loading}
      >
        {loading ? "Création du compte..." : "S'inscrire"}
      </button>
    </form>
  );
};

export default RegisterForm;
