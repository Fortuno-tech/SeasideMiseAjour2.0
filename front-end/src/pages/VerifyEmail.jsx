import { useEffect } from "react";
import { useNavigate, Link } from "react-router-dom";
import useOtp from "../hooks/useOtp";
import EmailForm from "../components/EmailForm";
import OtpForm from "../components/OtpForm";
import { APP_NAME } from "../config/config";
import "./authForms.css";

const VerifyEmail = () => {
  const navigate = useNavigate();
  const {
    email,
    step,
    loading,
    error,
    message,
    resendTimer,
    sendOtp,
    confirmOtp,
    resendOtp,
    reset,
  } = useOtp();

  // Mettre à jour le titre du document
  useEffect(() => {
    document.title = `Vérification E-mail | ${APP_NAME}`;
  }, []);

  const handleEmailSubmit = async (targetEmail) => {
    await sendOtp(targetEmail);
  };

  const handleOtpSubmit = async (code) => {
    const success = await confirmOtp(code);
    if (success) {
      // Rediriger vers le formulaire d'inscription en passant l'e-mail validé
      navigate("/register", { state: { email } });
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card">
        <h1 className="auth-title">Créer un compte</h1>
        <p className="auth-subtitle">
          {step === "email"
            ? "Commencez par valider votre adresse e-mail"
            : "Saisissez le code de confirmation reçu"}
        </p>

        {/* Indicateur de progression */}
        <div className="auth-steps-container">
          <div className="auth-steps-line">
            <div
              className="auth-steps-line-progress"
              style={{ width: step === "email" ? "0%" : "50%" }}
            />
          </div>

          <div className={`auth-step-item ${step === "email" ? "active" : "completed"}`}>
            <div className="auth-step-circle">1</div>
            <span className="auth-step-label">E-mail</span>
          </div>

          <div className={`auth-step-item ${step === "otp" ? "active" : ""}`}>
            <div className="auth-step-circle">2</div>
            <span className="auth-step-label">Vérification</span>
          </div>

          <div className="auth-step-item">
            <div className="auth-step-circle">3</div>
            <span className="auth-step-label">Inscription</span>
          </div>
        </div>

        {/* Messages d'état locaux (erreurs ou succès de renvoi) */}
        {error && <div className="auth-error-message" role="alert">{error}</div>}
        {message && <div className="auth-success-message" role="status">{message}</div>}

        {/* Formulaire dynamique selon l'étape */}
        {step === "email" ? (
          <EmailForm
            onSubmit={handleEmailSubmit}
            initialEmail={email}
            loading={loading}
          />
        ) : (
          <OtpForm
            email={email}
            onSubmit={handleOtpSubmit}
            onResend={resendOtp}
            onBack={reset}
            resendTimer={resendTimer}
            loading={loading}
          />
        )}

        <div className="auth-footer">
          Déjà inscrit ? <Link to="/login">Se connecter</Link>
        </div>
      </div>
    </div>
  );
};

export default VerifyEmail;
