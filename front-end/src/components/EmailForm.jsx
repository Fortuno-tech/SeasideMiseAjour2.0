import { useState } from "react";

const EmailForm = ({ onSubmit, initialEmail = "", loading = false }) => {
  const [email, setEmail] = useState(initialEmail);
  const [validationError, setValidationError] = useState("");

  const validateEmail = (val) => {
    if (!val) {
      return "L'adresse e-mail est obligatoire.";
    }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(val)) {
      return "Format d'adresse e-mail invalide.";
    }
    return "";
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const error = validateEmail(email);
    if (error) {
      setValidationError(error);
      return;
    }
    setValidationError("");
    onSubmit(email);
  };

  return (
    <form className="auth-form" onSubmit={handleSubmit}>
      {validationError && (
        <div className="auth-error-message" role="alert">
          {validationError}
        </div>
      )}

      <div className="auth-field">
        <label className="auth-label" htmlFor="email">
          Adresse e-mail
        </label>
        <input
          id="email"
          type="email"
          className="auth-input"
          placeholder="exemple@domaine.com"
          value={email}
          onChange={(e) => {
            setEmail(e.target.value);
            if (validationError) setValidationError("");
          }}
          disabled={loading}
          required
          autoComplete="email"
        />
        <span className="auth-help-text">
          Nous vous enverrons un code de confirmation à cette adresse.
        </span>
      </div>

      <button
        type="submit"
        className="auth-button"
        disabled={loading}
      >
        {loading ? "Envoi du code..." : "Vérifier mon e-mail"}
      </button>
    </form>
  );
};

export default EmailForm;
