import axiosInstance from "../api/axios";

/**
 * Service pour gérer les requêtes d'authentification et de vérification OTP.
 */
const authService = {
  /**
   * Étape 1 : Envoyer un code OTP à l'adresse e-mail saisie pour vérification.
   * Endpoint : POST /auth/verify-email
   * @param {string} email - L'adresse e-mail à vérifier.
   * @returns {Promise<object>} La réponse du serveur.
   */
  verifyEmail: async (email) => {
    const response = await axiosInstance.post("/auth/verify-email", { email });
    return response.data;
  },

  /**
   * Étape 2 : Confirmer la validité du code OTP reçu par e-mail.
   * Endpoint : POST /auth/confirm-otp
   * @param {string} email - L'adresse e-mail vérifiée.
   * @param {string} code - Le code OTP à 6 chiffres.
   * @returns {Promise<object>} La réponse du serveur confirmant la validation.
   */
  confirmOtp: async (email, code) => {
    const response = await axiosInstance.post("/auth/confirm-otp", {
      email,
      code,
    });
    return response.data;
  },

  /**
   * Étape 3 : Finaliser l'inscription de l'utilisateur avec ses informations personnelles.
   * Endpoint : POST /auth/register
   * @param {object} registerData - Les données d'inscription.
   * @param {string} registerData.nomUtilisateur - Le nom d'utilisateur (3-50 caractères).
   * @param {string} registerData.email - L'adresse e-mail vérifiée.
   * @param {string} registerData.motDePasse - Le mot de passe (min 6 caractères).
   * @param {string} registerData.role - Le rôle de l'utilisateur (ADMIN, CLIENT, COMPTOIRE).
   * @returns {Promise<object>} La réponse d'authentification contenant les tokens et les infos utilisateur.
   */
  register: async ({ nomUtilisateur, email, motDePasse, role }) => {
    const payload = {
      nomUtilisateur,
      email,
      motDePasse,
      role: role || "CLIENT", // Par défaut CLIENT si non spécifié
    };
    const response = await axiosInstance.post("/auth/register", payload);
    return response.data;
  },
};

export default authService;
