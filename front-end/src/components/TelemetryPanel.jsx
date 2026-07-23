import React from "react";
import "./websocket.css";

/**
 * Retourne la classe CSS de couleur en fonction du niveau de batterie
 */
function getBatteryClass(level) {
  if (level === null || level === undefined) return "medium";
  if (level > 60) return "high";
  if (level > 20) return "medium";
  return "low";
}

/**
 * Formate une date au format français lisible
 */
function formatDate(dateString) {
  if (!dateString) return "Aucune activité récente";
  try {
    const d = new Date(dateString);
    if (isNaN(d.getTime())) return dateString;
    return d.toLocaleString("fr-FR", {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      day: "2-digit",
      month: "2-digit",
      year: "numeric"
    });
  } catch (e) {
    return dateString;
  }
}

/**
 * Composant de suivi de la télémétrie des dispositifs physiques ESP32.
 * Affiche l'état du module Master et de tous les modules Slaves associés.
 * 
 * @param {object} props
 * @param {object} props.telemetry - Objet télémétrie contenant les infos Master et Slaves
 */
const TelemetryPanel = ({ telemetry }) => {
  const masterConnecte = telemetry?.masterConnecte ?? false;
  const batterieMaster = telemetry?.batterieMaster ?? 0;
  const derniereActiviteMaster = telemetry?.derniereActiviteMaster || null;
  const slaves = telemetry?.slaves || [];

  return (
    <div className="telemetry-grid">
      {/* 1. Module Master */}
      <div className="telemetry-card">
        <h3 className="telemetry-title">
          📡 Module Principal (Master)
        </h3>

        <div className="battery-display-container">
          <div className="battery-icon-wrapper">
            <div 
              className={`battery-icon-level ${getBatteryClass(batterieMaster)}`}
              style={{ width: `${batterieMaster}%` }}
            />
          </div>
          <div>
            <div style={{ fontWeight: 600, fontSize: "16px" }}>{batterieMaster}%</div>
            <div style={{ fontSize: "11px", color: "var(--color-muted)" }}>Niveau de batterie</div>
          </div>
        </div>

        <div className="telemetry-status-row">
          <span className="telemetry-label">Statut Connexion :</span>
          <span className={`badge-status ${masterConnecte ? "online" : "offline"}`}>
            {masterConnecte ? "Connecté" : "Hors ligne"}
          </span>
        </div>

        <div className="telemetry-status-row">
          <span className="telemetry-label">Dernier Ping :</span>
          <span className="telemetry-status-value">{formatDate(derniereActiviteMaster)}</span>
        </div>

        <div className="telemetry-status-row">
          <span className="telemetry-label">Rôle Système :</span>
          <span className="telemetry-status-value" style={{ fontStyle: "italic" }}>
            Passerelle MQTT $\leftrightarrow$ Slaves
          </span>
        </div>
      </div>

      {/* 2. Modules Slaves */}
      <div className="telemetry-card">
        <h3 className="telemetry-title">
          🚪 Bornes de Passage (Slaves)
        </h3>

        {slaves.length === 0 ? (
          <div className="empty-state" style={{ padding: "40px 0" }}>
            Aucun module esclave configuré pour cet événement.
          </div>
        ) : (
          <div style={{ maxHeight: "300px", overflowY: "auto", paddingRight: "4px" }}>
            {slaves.map((slave) => {
              const sId = slave.slaveId;
              const name = slave.nom || `Compteur #${sId}`;
              const isConnected = slave.estConnecte ?? false;
              const battery = slave.batterie ?? 0;
              const categoryName = slave.categorieAssociee || "Aucune catégorie";
              const lastSeen = slave.derniereActivite || null;

              return (
                <div key={sId} className="slave-row">
                  <div className="slave-row-header">
                    <span>{name}</span>
                    <span className={`badge-status ${isConnected ? "online" : "offline"}`}>
                      {isConnected ? "Actif" : "Inactif"}
                    </span>
                  </div>

                  <div className="slave-row-meta">
                    <span>Catégorie : <strong>{categoryName}</strong></span>
                    <span style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                      <div className="battery-icon-wrapper" style={{ width: "24px", height: "12px", borderWidth: "1px" }}>
                        <div 
                          className={`battery-icon-level ${getBatteryClass(battery)}`}
                          style={{ width: `${battery}%` }}
                        />
                      </div>
                      <strong>{battery}%</strong>
                    </span>
                  </div>

                  {lastSeen && (
                    <div style={{ fontSize: "10px", color: "var(--color-muted)", textAlign: "right", marginTop: "2px" }}>
                      Activité : {formatDate(lastSeen)}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export default TelemetryPanel;
