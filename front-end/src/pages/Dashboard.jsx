import { useCallback, useContext, useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import AuthContext from "../context/AuthProvider";
import { APP_NAME } from "../config/config";
import { fetchEsp32Dashboard, fetchEventById, fetchEvents } from "../services/events";
import useWebSocket from "../hooks/useWebSocket";
import AlertNotification from "../components/AlertNotification";
import BatteryStatus from "../components/BatteryStatus";
import ConnectionStatus from "../components/ConnectionStatus";
import LiveCounter from "../components/LiveCounter";
import "../screens/dashboard.css";
import "../components/websocket.css";

const formatPrice = (value) => {
  const amount = Number(value || 0);
  return `${new Intl.NumberFormat("fr-FR").format(amount)} Ar`;
};

const normalizeTelemetry = (data = {}) => ({
  batterieMaster: Number(data.batterieMaster ?? 0),
  masterConnecte: Boolean(data.masterConnecte),
  derniereActiviteMaster: data.derniereActiviteMaster || null,
  totalPersonnes: Number(data.totalPersonnes ?? 0),
  totalRevenus: Number(data.totalRevenus ?? 0),
  slaves: Array.isArray(data.slaves) ? data.slaves : [],
});

const Dashboard = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const selectedEventId = searchParams.get("eventId") || "";
  const { auth, logout } = useContext(AuthContext);
  const { subscribe } = useWebSocket();

  const [events, setEvents] = useState([]);
  const [eventsLoading, setEventsLoading] = useState(true);
  const [detailLoading, setDetailLoading] = useState(false);
  const [event, setEvent] = useState(null);
  const [telemetry, setTelemetry] = useState(null);
  const [alerts, setAlerts] = useState([]);

  const userName = auth.profile?.nomUtilisateur || auth.userName || "Organisateur";

  useEffect(() => {
    document.title = `Tableau de bord | ${APP_NAME}`;
  }, []);

  useEffect(() => {
    let active = true;

    const loadEvents = async () => {
      try {
        const data = await fetchEvents();
        if (!active) return;

        setEvents(data);

        if (!selectedEventId && data.length) {
          setSearchParams({ eventId: String(data[0].id) }, { replace: true });
        }
      } catch (error) {
        console.error("Unable to load events", error);
      } finally {
        if (active) setEventsLoading(false);
      }
    };

    loadEvents();

    return () => {
      active = false;
    };
  }, [selectedEventId, setSearchParams]);

  useEffect(() => {
    if (!selectedEventId) return undefined;

    let active = true;

    const loadDetails = async () => {
      setDetailLoading(true);
      try {
        const [eventData, telemetryData] = await Promise.all([
          fetchEventById(selectedEventId),
          fetchEsp32Dashboard(selectedEventId),
        ]);

        if (!active) return;
        setEvent(eventData);
        setTelemetry(normalizeTelemetry(telemetryData));
        setAlerts([]);
      } catch (error) {
        console.error("Unable to load event dashboard", error);
        if (active) {
          setEvent(null);
          setTelemetry(null);
        }
      } finally {
        if (active) setDetailLoading(false);
      }
    };

    loadDetails();

    return () => {
      active = false;
    };
  }, [selectedEventId]);

  const handleComptageMessage = useCallback((payload) => {
    setEvent((current) => {
      if (!current) return current;

      const categories = (current.categories || []).map((category) => {
        const categoryId = payload?.categorieId || payload?.categoryId;
        if (String(category.id) !== String(categoryId)) return category;

        return {
          ...category,
          nombreEntrees: Number(payload.totalCategorie ?? payload.nombreEntrees ?? category.nombreEntrees ?? 0),
          revenuCategorie: Number(payload.revenuCategorie ?? category.revenuCategorie ?? 0),
        };
      });

      return {
        ...current,
        categories,
        gates: categories.map((category) => ({
          id: category.id,
          name: category.nom,
          price: Number(category.prix || 0),
          count: Number(category.nombreEntrees || 0),
          deviceCode: category.couleur || "",
        })),
      };
    });

    setTelemetry((current) => ({
      ...normalizeTelemetry(current),
      totalPersonnes: Number(payload?.totalEvenement ?? payload?.totalPersonnes ?? current?.totalPersonnes ?? 0),
      totalRevenus: Number(payload?.totalRevenus ?? current?.totalRevenus ?? 0),
    }));
  }, []);

  const handleTelemetryMessage = useCallback((payload) => {
    setTelemetry((current) => normalizeTelemetry({ ...current, ...payload }));
  }, []);

  const handleAlert = useCallback((alert) => {
    setAlerts((current) => [alert, ...current].slice(0, 10));
  }, []);

  useEffect(() => {
    if (!selectedEventId) return undefined;

    const comptageSub = subscribe(`/topic/comptage/${selectedEventId}`, handleComptageMessage);
    const telemetrySub = subscribe(`/topic/telemetrie/${selectedEventId}`, handleTelemetryMessage);

    return () => {
      comptageSub.unsubscribe();
      telemetrySub.unsubscribe();
    };
  }, [handleComptageMessage, handleTelemetryMessage, selectedEventId, subscribe]);

  const totals = useMemo(() => {
    const categories = event?.categories || [];
    const totalPeople = telemetry?.totalPersonnes ?? categories.reduce((sum, item) => sum + Number(item.nombreEntrees || 0), 0);
    const totalRevenue = telemetry?.totalRevenus ?? categories.reduce(
      (sum, item) => sum + Number(item.revenuCategorie ?? Number(item.nombreEntrees || 0) * Number(item.prix || 0)),
      0
    );
    const activeDevices = (telemetry?.slaves || []).filter((slave) => slave.estConnecte).length;
    const totalDevices = telemetry?.slaves?.length || 0;

    return { totalPeople, totalRevenue, activeDevices, totalDevices };
  }, [event?.categories, telemetry]);

  const handleSelectEvent = (event) => {
    const nextId = event.target.value;
    setEvent(null);
    setTelemetry(null);
    setAlerts([]);
    setSearchParams(nextId ? { eventId: nextId } : {}, { replace: true });
  };

  const handleLogout = async () => {
    await logout();
    navigate("/login");
  };

  return (
    <div className="dashboard-page">
      <header className="dashboard-header" id="dashboard-header">
        <div className="dashboard-live-heading">
          <h1 className="dashboard-brand">{APP_NAME} Live</h1>
          <ConnectionStatus />
        </div>
        <div className="dashboard-user">
          <span className="dashboard-username">{userName}</span>
          <button className="dashboard-button" onClick={() => navigate("/profile")}>Mon profil</button>
          <button className="dashboard-logout" onClick={handleLogout}>Se deconnecter</button>
        </div>
      </header>

      {selectedEventId && <AlertNotification eventId={selectedEventId} onAlert={handleAlert} />}

      <main className="dashboard-main">
        <div className="dashboard-toolbar dashboard-live-toolbar">
          <div>
            <h2 className="dashboard-section-title">Suivi temps reel</h2>
            <p className="dashboard-live-subtitle">Comptage, revenus, batterie et alertes de l'evenement actif.</p>
          </div>

          <div className="dashboard-event-selector">
            <label htmlFor="event-selector">Evenement</label>
            <select id="event-selector" className="login-input" value={selectedEventId} onChange={handleSelectEvent} disabled={eventsLoading}>
              <option value="">Choisir un evenement</option>
              {events.map((item) => (
                <option key={item.id} value={item.id}>{item.name}</option>
              ))}
            </select>
          </div>
        </div>

        {!selectedEventId ? (
          <div className="empty-state">Selectionnez un evenement pour demarrer le suivi temps reel.</div>
        ) : detailLoading && !event ? (
          <div className="empty-state">Chargement du tableau de bord...</div>
        ) : !event ? (
          <div className="empty-state">Impossible de charger les donnees de cet evenement.</div>
        ) : (
          <div className="dashboard-live-content">
            <div className="dashboard-live-titlebar">
              <div>
                <h3>{event.name}</h3>
                <p>{event.date} - {event.location}</p>
              </div>
              <Link to={`/event/${event.id}`} className="details-back-link">Gerer l'evenement</Link>
            </div>

            <div className="dashboard-metrics-summary">
              <div className="dashboard-metric-box">
                <div className="dashboard-metric-label">Affluence totale</div>
                <div className="dashboard-metric-value">{totals.totalPeople}</div>
              </div>
              <div className="dashboard-metric-box">
                <div className="dashboard-metric-label">Revenus estimes</div>
                <div className="dashboard-metric-value revenue">{formatPrice(totals.totalRevenue)}</div>
              </div>
              <div className="dashboard-metric-box">
                <div className="dashboard-metric-label">Bornes actives</div>
                <div className="dashboard-metric-value devices">{totals.activeDevices} / {totals.totalDevices}</div>
              </div>
            </div>

            <section className="dashboard-live-section">
              <h4>Compteurs par categorie</h4>
              <LiveCounter categories={event.categories} />
            </section>

            <section className="dashboard-live-section">
              <h4>Telemetrie et batterie</h4>
              <BatteryStatus telemetry={telemetry} />
            </section>

            <section className="dashboard-live-section">
              <h4>Journal des alertes</h4>
              {alerts.length ? (
                <div className="alert-log">
                  {alerts.map((alert) => (
                    <div className={`alert-log-row ${alert.niveau.toLowerCase()}`} key={alert.id}>
                      <strong>{alert.code}</strong>
                      <span>{alert.message}</span>
                      <time>{alert.timestamp}</time>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="empty-state">Aucune alerte recue pendant cette session.</div>
              )}
            </section>
          </div>
        )}
      </main>
    </div>
  );
};

export default Dashboard;
