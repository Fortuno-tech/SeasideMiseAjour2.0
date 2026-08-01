import { useState, useRef, useEffect } from "react";

const OtpForm = ({
  email,
  onSubmit,
  onResend,
  onBack,
  resendTimer = 0,
  loading = false,
}) => {
  const [otp, setOtp] = useState(new Array(6).fill(""));
  const [validationError, setValidationError] = useState("");
  const inputRefs = useRef([]);

  // Focus sur le premier champ lors du montage
  useEffect(() => {
    if (inputRefs.current[0]) {
      inputRefs.current[0].focus();
    }
  }, []);

  const handleChange = (element, index) => {
    const value = element.value;
    if (isNaN(value)) return; // Autoriser uniquement les chiffres

    const newOtp = [...otp];
    // Prendre uniquement le dernier caractère saisi (au cas où il y en a plusieurs)
    newOtp[index] = value.substring(value.length - 1);
    setOtp(newOtp);
    setValidationError("");

    // Déplacer le focus vers le champ suivant si un chiffre est saisi
    if (newOtp[index] !== "" && index < 5) {
      inputRefs.current[index + 1].focus();
    }
  };

  const handleKeyDown = (e, index) => {
    // Si l'utilisateur appuie sur Retour arrière et le champ actuel est vide
    if (e.key === "Backspace" && otp[index] === "" && index > 0) {
      const newOtp = [...otp];
      newOtp[index - 1] = ""; // Vider le champ précédent
      setOtp(newOtp);
      inputRefs.current[index - 1].focus(); // Focus sur le champ précédent
    }
  };

  const handlePaste = (e) => {
    e.preventDefault();
    const pastedData = e.clipboardData.getData("text");
    
    // Vérifier si le contenu collé est un nombre à 6 chiffres
    if (/^\d{6}$/.test(pastedData)) {
      const digits = pastedData.split("");
      setOtp(digits);
      setValidationError("");
      // Mettre le focus sur le dernier champ
      inputRefs.current[5].focus();
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const codeString = otp.join("");
    
    if (codeString.length < 6) {
      setValidationError("Veuillez saisir le code à 6 chiffres.");
      return;
    }
    
    setValidationError("");
    onSubmit(codeString);
  };

  return (
    <form className="auth-form" onSubmit={handleSubmit}>
      {validationError && (
        <div className="auth-error-message" role="alert">
          {validationError}
        </div>
      )}

      <div className="auth-field">
        <p className="otp-instructions">
          Un code de confirmation a été envoyé à :<br />
          <strong>{email}</strong>
        </p>
        
        <div className="otp-inputs-wrapper" onPaste={handlePaste}>
          {otp.map((digit, index) => (
            <input
              key={index}
              ref={(el) => (inputRefs.current[index] = el)}
              type="text"
              inputMode="numeric"
              pattern="[0-9]*"
              maxLength="1"
              className="otp-digit-input"
              value={digit}
              onChange={(e) => handleChange(e.target, index)}
              onKeyDown={(e) => handleKeyDown(e, index)}
              disabled={loading}
              required
            />
          ))}
        </div>
      </div>

      <button
        type="submit"
        className="auth-button"
        disabled={loading}
      >
        {loading ? "Validation..." : "Valider le code"}
      </button>

      <div className="otp-actions">
        <button
          type="button"
          className="auth-link-button resend-btn"
          onClick={onResend}
          disabled={resendTimer > 0 || loading}
        >
          {resendTimer > 0
            ? `Renvoyer le code (${resendTimer}s)`
            : "Renvoyer un code"}
        </button>

        <button
          type="button"
          className="auth-link-button back-btn"
          onClick={onBack}
          disabled={loading}
        >
          Modifier l'e-mail
        </button>
      </div>
    </form>
  );
};

export default OtpForm;
