import { useState, useContext, useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import authService from "../services/authService";
import RegisterForm from "../components/RegisterForm";
import AuthContext from "../context/AuthProvider";
import { APP_NAME } from "../config/config";
import "./authForms.css";

const Register = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { setAuth } = useContext(AuthContext);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const email = location.state?.email;

  // Redirection de sécurité si aucun email vérifié n'est trouvé dans le state
  useEffect(() => {
    if (!email) {
      navigate("/verify-email", { replace: true });
    }
  }, [email, navigate]);

  // Mettre à jour le titre du document
  useEffect(() => {
    document.title = `Inscription | ${APP_NAME}`;
  }, []);

  const handleRegisterSubmit = async ({ nomUtilisateur, email, motDePasse, role }) => {
    setLoading(true);
    setError(null);

    try {
      // Appel API d'inscription
      const response = await authService.register({
        nomUtilisateur,
        email,
        motDePasse,
        role,
      });

      // L'inscription renvoie les tokens d'authentification (AuthResponse)
      const accessToken = response?.token;
      const refreshToken = response?.refreshToken;
      const userRole = response?.role;
      const userName = response?.nomUtilisateur;

      // Authentification automatique de l'utilisateur sur le client
      setAuth({
        email,
        accessToken,
        refreshToken,
        userRole,
        userName,
      });

      // Redirection selon le rôle de l'utilisateur
      if (userRole === "ADMIN") {
        navigate("/admin/");
      } else {
        navigate("/dashboard");
      }
    } catch (err) {
      const errorMsg =
        err.response?.data?.message ||
        err.response?.data?.error ||
        "Une erreur s'est produite lors de l'inscription. Veuillez réessayer.";
      setError(errorMsg);
    } finally {
      setLoading(false);
    }
  };

  // Ne rien afficher pendant la redirection de sécurité si l'email est absent
  if (!email) {
    return null;
  }

  return (
    <div className="auth-page">
      <div className="auth-card">
        <h1 className="auth-title">Créer un compte</h1>
        <p className="auth-subtitle">
          Finalisez votre inscription en complétant vos informations
        </p>

        {/* Indicateur de progression */}
        <div className="auth-steps-container">
          <div className="auth-steps-line">
            <div
              className="auth-steps-line-progress"
              style={{ width: "100%" }}
            />
          </div>

          <div className="auth-step-item completed">
            <div className="auth-step-circle">1</div>
            <span className="auth-step-label">E-mail</span>
          </div>

          <div className="auth-step-item completed">
            <div className="auth-step-circle">2</div>
            <span className="auth-step-label">Vérification</span>
          </div>

          <div className="auth-step-item active">
            <div className="auth-step-circle">3</div>
            <span className="auth-step-label">Inscription</span>
          </div>
        </div>

        {/* Message d'erreur local si l'inscription échoue */}
        {error && <div className="auth-error-message" role="alert">{error}</div>}

        <RegisterForm
          email={email}
          onSubmit={handleRegisterSubmit}
          loading={loading}
        />
      </div>
    </div>
  );
};

export default Register;
