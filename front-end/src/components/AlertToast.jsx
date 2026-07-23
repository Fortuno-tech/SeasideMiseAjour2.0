import React, { useState, useEffect } from "react";
import useWebSocket from "../hooks/useWebSocket";
import "./websocket.css";

/**
 * Synthétise un son d'alarme électronique en utilisant l'API Web Audio native du navigateur.
 * Ne nécessite aucun fichier sonore externe.
 */
const playCriticalAlarm = () => {
  try {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return;

    const audioCtx = new AudioContextClass();
    const playTone = (frequency, startTime, duration) => {
      const oscillator = audioCtx.createOscillator();
      const gainNode = audioCtx.createGain();

      oscillator.type = "sawtooth"; // Son strident type alarme
      oscillator.frequency.value = frequency;

      gainNode.gain.setValueAtTime(0.3, startTime);
      gainNode.gain.exponentialRampToValueAtTime(0.01, startTime + duration);

      oscillator.connect(gainNode);
      gainNode.connect(audioCtx.destination);

      oscillator.start(startTime);
      oscillator.stop(startTime + duration);
    };

    const now = audioCtx.currentTime;
    // Série de 3 bip-bips d'alerte
    playTone(987.77, now, 0.15);       // Note B5
    playTone(987.77, now + 0.2, 0.15); // Note B5
    playTone(1318.51, now + 0.4, 0.3); // Note E6 (plus haute, plus longue)
  } catch (e) {
    console.warn("[Alert Toast] Lecture audio bloquée par la politique du navigateur ou non supportée.", e);
  }
};

/**
 * Composant de notifications Toasts.
 * S'abonne au canal d'alerte de l'événement et affiche les alertes en temps réel.
 * Produit un avertissement sonore strident lors d'un événement critique.
 * 
 * @param {object} props
 * @param {string} props.eventId - UUID de l'événement en cours d'affichage
 */
const AlertToast = ({ eventId }) => {
  const { subscribe } = useWebSocket();
  const [toasts, setToasts] = useState([]);

  useEffect(() => {
    if (!eventId) return;

    console.log(`[Alert Toast] Abonnement aux alertes pour l'événement ${eventId}`);

    // Abonnement dynamique au topic d'alerte
    const subscription = subscribe(`/topic/alerte/${eventId}`, (alertData) => {
      const newToast = {
        id: `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        code: alertData.code || "ALERTE",
        message: alertData.message || "Alerte reçue",
        niveau: alertData.niveau || "INFO",
        timestamp: new Date().toLocaleTimeString("fr-FR"),
      };

      // Ajouter le nouveau toast en haut de la liste
      setToasts((currentToasts) => [newToast, ...currentToasts]);

      // Jouer un avertisseur sonore si le niveau est CRITIQUE
      if (alertData.niveau === "CRITIQUE") {
        playCriticalAlarm();
      }

      // Auto-suppression du toast après 5 secondes
      setTimeout(() => {
        setToasts((currentToasts) => currentToasts.filter((t) => t.id !== newToast.id));
      }, 5000);
    });

    // Cleanup de la souscription
    return () => {
      if (subscription) {
        subscription.unsubscribe();
      }
    };
  }, [eventId, subscribe]);

  const removeToast = (id) => {
    setToasts((currentToasts) => currentToasts.filter((t) => t.id !== id));
  };

  const getEmojiIcon = (niveau) => {
    switch (niveau) {
      case "CRITIQUE":
        return "🚨";
      case "WARN":
        return "⚠️";
      case "INFO":
      default:
        return "ℹ️";
    }
  };

  return (
    <div className="alert-toast-container">
      {toasts.map((toast) => (
        <div 
          key={toast.id} 
          className={`alert-toast ${toast.niveau.toLowerCase()}`}
        >
          <div className="alert-toast-icon">
            {getEmojiIcon(toast.niveau)}
          </div>
          
          <div className="alert-toast-content">
            <div className="alert-toast-title">
              {toast.code} <span style={{ fontWeight: "normal", opacity: 0.7 }}>• {toast.timestamp}</span>
            </div>
            <div className="alert-toast-message">
              {toast.message}
            </div>
          </div>

          <button 
            className="alert-toast-close" 
            onClick={() => removeToast(toast.id)}
            aria-label="Fermer"
          >
            ×
          </button>

          {/* Barre de progression visuelle indiquant le temps restant */}
          <div className="alert-toast-progress" />
        </div>
      ))}
    </div>
  );
};

export default AlertToast;
