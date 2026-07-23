import "./websocket.css";

const clampBattery = (value) => Math.max(0, Math.min(100, Number(value ?? 0)));

const batteryClass = (value) => {
  const level = clampBattery(value);
  if (level <= 20) return "low";
  if (level <= 60) return "medium";
  return "high";
};

const formatDate = (value) => {
  if (!value) return "Aucune activite recente";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;

  return date.toLocaleString("fr-FR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
};

const BatteryMeter = ({ value }) => {
  const level = clampBattery(value);

  return (
    <span className="battery-display-container compact">
      <span className="battery-icon-wrapper">
        <span className={`battery-icon-level ${batteryClass(level)}`} style={{ width: `${level}%` }} />
      </span>
      <strong>{level}%</strong>
    </span>
  );
};

const BatteryStatus = ({ telemetry }) => {
  const masterBattery = clampBattery(telemetry?.batterieMaster);
  const masterConnected = Boolean(telemetry?.masterConnecte);
  const slaves = Array.isArray(telemetry?.slaves) ? telemetry.slaves : [];

  return (
    <div className="telemetry-grid">
      <article className="telemetry-card">
        <h3 className="telemetry-title">Module principal</h3>
        <div className="telemetry-status-row">
          <span className="telemetry-label">Connexion</span>
          <span className={`badge-status ${masterConnected ? "online" : "offline"}`}>
            {masterConnected ? "Actif" : "Hors ligne"}
          </span>
        </div>
        <div className="telemetry-status-row">
          <span className="telemetry-label">Batterie</span>
          <BatteryMeter value={masterBattery} />
        </div>
        <div className="telemetry-status-row">
          <span className="telemetry-label">Derniere activite</span>
          <span className="telemetry-status-value">{formatDate(telemetry?.derniereActiviteMaster)}</span>
        </div>
      </article>

      <article className="telemetry-card">
        <h3 className="telemetry-title">Bornes de passage</h3>
        {!slaves.length ? (
          <div className="empty-state">Aucune borne configuree pour cet evenement.</div>
        ) : (
          <div className="slave-list">
            {slaves.map((slave) => {
              const id = slave.slaveId || slave.id || slave.nom;
              const name = slave.nom || `Borne ${id}`;
              const isConnected = Boolean(slave.estConnecte ?? slave.connecte);
              const battery = clampBattery(slave.batterie ?? slave.batterieSlave);

              return (
                <div className="slave-row" key={id}>
                  <div className="slave-row-header">
                    <span>{name}</span>
                    <span className={`badge-status ${isConnected ? "online" : "offline"}`}>
                      {isConnected ? "Actif" : "Inactif"}
                    </span>
                  </div>
                  <div className="slave-row-meta">
                    <span>{slave.categorieAssociee || slave.categorie || "Sans categorie"}</span>
                    <BatteryMeter value={battery} />
                  </div>
                  <div className="slave-row-last-seen">
                    {formatDate(slave.derniereActivite || slave.lastSeen)}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </article>
    </div>
  );
};

export default BatteryStatus;
