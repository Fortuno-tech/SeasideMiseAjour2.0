import useWebSocket from "../hooks/useWebSocket";
import "./websocket.css";

const ConnectionStatus = () => {
  const { connected, connecting, error } = useWebSocket();

  if (connected) {
    return (
      <div className="ws-status-badge connected" title="Flux temps reel actif">
        <span className="ws-status-dot" />
        <span>Connecte</span>
      </div>
    );
  }

  if (connecting) {
    return (
      <div className="ws-status-badge connecting" title="Tentative de reconnexion">
        <span className="ws-status-dot" />
        <span>Reconnexion</span>
      </div>
    );
  }

  return (
    <div
      className="ws-status-badge disconnected"
      title={error ? `Erreur: ${error}` : "Flux temps reel inactif"}
    >
      <span className="ws-status-dot" />
      <span>Deconnecte</span>
    </div>
  );
};

export default ConnectionStatus;
