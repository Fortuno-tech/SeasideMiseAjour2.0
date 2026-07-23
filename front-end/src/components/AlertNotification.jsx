import { useEffect, useRef, useState } from "react";
import useWebSocket from "../hooks/useWebSocket";
import "./websocket.css";

const TOAST_TTL_MS = 5000;

const playCriticalAlarm = () => {
  try {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return;

    const audioContext = new AudioContextClass();
    const now = audioContext.currentTime;

    [0, 0.18, 0.36].forEach((offset, index) => {
      const oscillator = audioContext.createOscillator();
      const gain = audioContext.createGain();

      oscillator.type = "sawtooth";
      oscillator.frequency.value = index === 2 ? 1318.51 : 987.77;
      gain.gain.setValueAtTime(0.18, now + offset);
      gain.gain.exponentialRampToValueAtTime(0.01, now + offset + 0.14);
      oscillator.connect(gain);
      gain.connect(audioContext.destination);
      oscillator.start(now + offset);
      oscillator.stop(now + offset + 0.16);
    });
  } catch (error) {
    console.warn("[AlertNotification] Audio notification blocked", error);
  }
};

const normalizeAlert = (alert) => ({
  id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
  code: alert?.code || "ALERTE",
  message: alert?.message || "Nouvelle alerte recue",
  niveau: alert?.niveau || alert?.level || "INFO",
  timestamp: new Date().toLocaleTimeString("fr-FR"),
});

const AlertNotification = ({ eventId, onAlert }) => {
  const { subscribe } = useWebSocket();
  const [toasts, setToasts] = useState([]);
  const timers = useRef(new Map());

  useEffect(() => {
    if (!eventId) return undefined;

    const subscription = subscribe(`/topic/alerte/${eventId}`, (payload) => {
      const alert = normalizeAlert(payload);

      setToasts((current) => [alert, ...current].slice(0, 4));
      onAlert?.(alert);

      if (alert.niveau === "CRITIQUE") {
        playCriticalAlarm();
      }

      const timer = window.setTimeout(() => {
        setToasts((current) => current.filter((toast) => toast.id !== alert.id));
        timers.current.delete(alert.id);
      }, TOAST_TTL_MS);

      timers.current.set(alert.id, timer);
    });

    return () => {
      subscription.unsubscribe();
    };
  }, [eventId, onAlert, subscribe]);

  useEffect(() => {
    const activeTimers = timers.current;

    return () => {
      activeTimers.forEach((timer) => window.clearTimeout(timer));
      activeTimers.clear();
    };
  }, []);

  const removeToast = (id) => {
    const timer = timers.current.get(id);
    if (timer) window.clearTimeout(timer);
    timers.current.delete(id);
    setToasts((current) => current.filter((toast) => toast.id !== id));
  };

  return (
    <div className="alert-toast-container" aria-live="polite" aria-relevant="additions">
      {toasts.map((toast) => (
        <div key={toast.id} className={`alert-toast ${toast.niveau.toLowerCase()}`}>
          <div className="alert-toast-content">
            <div className="alert-toast-title">
              {toast.code} <span>{toast.timestamp}</span>
            </div>
            <div className="alert-toast-message">{toast.message}</div>
          </div>
          <button className="alert-toast-close" onClick={() => removeToast(toast.id)} aria-label="Fermer">
            x
          </button>
          <div className="alert-toast-progress" />
        </div>
      ))}
    </div>
  );
};

export default AlertNotification;
