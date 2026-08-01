import { useState, useEffect, useCallback } from "react";
import authService from "../services/authService";

const RESEND_TIMEOUT = 60; // Temps d'attente pour le renvoi (en secondes)

export const useOtp = () => {
  const [email, setEmail] = useState("");
  const [step, setStep] = useState("email"); // "email" | "otp"
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [message, setMessage] = useState(null);
  const [resendTimer, setResendTimer] = useState(0);

  // Gérer le compte à rebours pour le renvoi d'OTP
  useEffect(() => {
    if (resendTimer <= 0) return;

    const interval = setInterval(() => {
      setResendTimer((prev) => prev - 1);
    }, 1000);

    return () => clearInterval(interval);
  }, [resendTimer]);

  /**
   * Envoyer le code OTP à l'adresse e-mail spécifiée
   * @param {string} targetEmail 
   */
  const sendOtp = useCallback(async (targetEmail) => {
    setLoading(true);
    setError(null);
    setMessage(null);

    try {
      const response = await authService.verifyEmail(targetEmail);
      setEmail(targetEmail);
      setStep("otp");
      setMessage(response?.message || `Un code de vérification a été envoyé à ${targetEmail}.`);
      setResendTimer(RESEND_TIMEOUT);
      return true;
    } catch (err) {
      // Les erreurs globales sont déjà affichées par l'intercepteur,
      // mais on gère l'état local pour le formulaire.
      const errorMsg =
        err.response?.data?.message ||
        err.response?.data?.error ||
        "Impossible d'envoyer l'OTP. Veuillez vérifier votre adresse e-mail.";
      setError(errorMsg);
      return false;
    } finally {
      setLoading(false);
    }
  }, []);

  /**
   * Confirmer le code OTP saisi
   * @param {string} code 
   * @returns {Promise<boolean>} Vrai si l'OTP est validé
   */
  const confirmOtp = useCallback(async (code) => {
    if (!email) {
      setError("Adresse e-mail manquante. Veuillez recommencer.");
      setStep("email");
      return false;
    }

    setLoading(true);
    setError(null);
    setMessage(null);

    try {
      await authService.confirmOtp(email, code);
      return true;
    } catch (err) {
      const errorMsg =
        err.response?.data?.message ||
        err.response?.data?.error ||
        "Code de vérification incorrect ou expiré.";
      setError(errorMsg);
      return false;
    } finally {
      setLoading(false);
    }
  }, [email]);

  /**
   * Renvoyer le code OTP à l'adresse e-mail actuelle
   */
  const resendOtp = useCallback(async () => {
    if (!email) return false;
    if (resendTimer > 0) return false;

    setLoading(true);
    setError(null);
    setMessage(null);

    try {
      const response = await authService.verifyEmail(email);
      setMessage(response?.message || "Un nouveau code a été envoyé.");
      setResendTimer(RESEND_TIMEOUT);
      return true;
    } catch (err) {
      const errorMsg =
        err.response?.data?.message ||
        err.response?.data?.error ||
        "Impossible de renvoyer le code. Veuillez réessayer.";
      setError(errorMsg);
      return false;
    } finally {
      setLoading(false);
    }
  }, [email, resendTimer]);

  /**
   * Réinitialiser le flux pour retourner à l'étape e-mail
   */
  const reset = useCallback(() => {
    setStep("email");
    setError(null);
    setMessage(null);
    setResendTimer(0);
  }, []);

  return {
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
  };
};

export default useOtp;
