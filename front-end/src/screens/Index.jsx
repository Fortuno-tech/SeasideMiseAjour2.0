import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import axios from "axios";
import axiosInstance from "../api/axios";
import { APP_NAME } from "../config/config";
import "./home.css";

/* ------------------------------------------------------------------ */
/*  API publique                                                       */
/*  On utilise axios "nu" (sans l'intercepteur) : pas de token envoyé, */
/*  pas de toast d'erreur automatique sur une page publique.           */
/*  ⚠️ Endpoints à confirmer avec le backend :                         */
/*     GET  /public/events        → événements partagés par les admins */
/*     POST /public/reservations  → créer une réservation              */
/* ------------------------------------------------------------------ */
const publicApi = axios.create({ baseURL: axiosInstance.defaults.baseURL });

/* ------------------------------ Données démo ----------------------- */
// Affichées uniquement si l'API publique est injoignable, pour pouvoir voir la page.
const daysFromNow = (n) => {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return d.toISOString().slice(0, 10);
};

const DEMO_EVENTS = [
  {
    id: "demo-1",
    name: "Seaside Party",
    date: daysFromNow(4),
    location: "Plage de Salazamay, Toamasina",
    description: "DJ sets les pieds dans le sable, du coucher de soleil jusqu'à minuit.",
    gates: [
      { id: "d1-s", name: "Standard", price: 15000 },
      { id: "d1-v", name: "VIP", price: 40000 },
    ],
  },
  {
    name: "Makua Festival",
    id: "demo-2",
    date: daysFromNow(11),
    location: "Hôtel de la Plage, Toamasina",
    description: "Les meilleurs groupes de la côte est sur une seule scène.",
    gates: [
      { id: "d2-s", name: "Standard", price: 20000 },
      { id: "d2-v", name: "Carré or", price: 60000 },
    ],
  },
  {
    id: "demo-3",
    name: "Boat Party",
    date: daysFromNow(19),
    location: "Port de Toamasina",
    description: "Trois heures en mer, musique à bord, places limitées.",
    gates: [{ id: "d3-s", name: "Embarquement", price: 35000 }],
  },
  {
    id: "demo-4",
    name: "Festival Vibe Océan",
    date: daysFromNow(32),
    location: "Parc Ivoloina",
    description: "Deux jours de concerts, food trucks et DJ sets.",
    gates: [
      { id: "d4-s", name: "Pass 1 jour", price: 25000 },
      { id: "d4-v", name: "Pass 2 jours", price: 45000 },
    ],
  },
];

/* ------------------------------ Utilitaires ------------------------ */
const parseDate = (value) => {
  if (!value) return null;
  const d = /^\d{4}-\d{2}-\d{2}\$/.test(value) ? new Date(`${value}T00:00:00`) : new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
};

const formatPrice = (n) =>
  n == null ? "Tarif à venir" : `${Number(n).toLocaleString("fr-FR")} Ar`;

const longDate = (d) =>
  d ? d.toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" }) : "Date à venir";

const startOfToday = () => {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
};

const hueFromString = (str = "") => {
  let h = 0;
  for (let i = 0; i < str.length; i += 1) h = (h * 31 + str.charCodeAt(i)) % 360;
  return h;
};

// Les événements n'ont pas toujours d'image : on génère un dégradé stable à partir du nom.
const coverStyle = (ev) => {
  if (ev.cover) return { backgroundImage: `url(${ev.cover})` };
  const h = 150 + (hueFromString(ev.name) % 80); // reste dans la famille vert-bleu / sunset
  return {
    backgroundImage: `linear-gradient(135deg, hsl(${h} 70% 22%) 0%, hsl(${(h + 150) % 360} 80% 45%) 120%)`,
  };
};

const normalize = (ev) => {
  const rawTickets = ev.gates || ev.tickets || ev.tarifs || [];
  const tickets = rawTickets.length
    ? rawTickets.map((g, i) => ({
        id: g.id ?? `t-${i}`,
        name: g.name || g.nom || `Entrée ${i + 1}`,
        price: g.price == null ? null : Number(g.price),
      }))
    : [{ id: "standard", name: "Entrée standard", price: null }];

  return {
    id: ev.id,
    name: ev.name || ev.nom || "Événement",
    date: ev.date,
    location: ev.location || ev.lieu || "",
    description: ev.description || "",
    cover: ev.cover || "",
    // Un événement désactivé par l'admin ne doit pas apparaître ici.
    active: !(ev.active === false || ev.actif === false),
    tickets,
  };
};

const lowestPrice = (ev) => {
  const prices = ev.tickets.map((t) => t.price).filter((p) => p != null);
  return prices.length ? Math.min(...prices) : null;
};

/* ------------------------------ Hooks ------------------------------ */
const useCountdown = (target) => {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);
  if (!target) return null;
  const diff = Math.max(0, target.getTime() - now);
  return {
    over: diff === 0,
    d: Math.floor(diff / 86400000),
    h: Math.floor((diff % 86400000) / 3600000),
    m: Math.floor((diff % 3600000) / 60000),
    s: Math.floor((diff % 60000) / 1000),
  };
};

const useReveal = () => {
  const ref = useRef(null);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      setSeen(true);
      return undefined;
    }
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setSeen(true);
          io.disconnect();
        }
      },
      { threshold: 0.15 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return [ref, seen];
};

/* ------------------------------ Composants ------------------------- */
const Countdown = ({ target }) => {
  const c = useCountdown(target);
  if (!c) return null;
  if (c.over) return <p className="hm-live">C'est aujourd'hui. Ça se passe maintenant.</p>;

  const cells = [
    ["jours", c.d],
    ["heures", c.h],
    ["min", c.m],
    ["sec", c.s],
  ];
  return (
    <div className="hm-countdown" role="timer" aria-label="Temps restant avant l'événement">
      {cells.map(([label, value]) => (
        <div className="hm-count-cell" key={label}>
          <span className="hm-count-num" key={`${label}-${value}`}>
            {String(value).padStart(2, "0")}
          </span>
          <span className="hm-count-label">{label}</span>
        </div>
      ))}
    </div>
  );
};

const Marquee = ({ events }) => {
  if (!events.length) return null;
  const repeat = Math.max(1, Math.ceil(8 / events.length));
  const base = Array.from({ length: repeat }, () => events).flat();

  const renderRow = (suffix) =>
    base.map((ev, i) => {
      const d = parseDate(ev.date);
      return (
        <span className="hm-marquee-item" key={`${suffix}-${ev.id}-${i}`}>
          <span className="hm-marquee-name">{ev.name}</span>
          <span className="hm-marquee-date">
            {d ? d.toLocaleDateString("fr-FR", { day: "numeric", month: "short" }) : ""}
          </span>
          <span className="hm-marquee-dot" aria-hidden="true" />
        </span>
      );
    });

  return (
    <div className="hm-marquee" aria-hidden="true">
      <div className="hm-marquee-track">
        {renderRow("a")}
        {renderRow("b")}
      </div>
    </div>
  );
};

const EventCard = ({ ev, index, onReserve }) => {
  const [ref, seen] = useReveal();
  const cardRef = useRef(null);
  const d = parseDate(ev.date);
  const from = lowestPrice(ev);

  const onMove = (e) => {
    if (e.pointerType !== "mouse") return;
    const el = cardRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width;
    const y = (e.clientY - r.top) / r.height;
    el.style.setProperty("--mx", `${x * 100}%`);
    el.style.setProperty("--my", `${y * 100}%`);
    el.style.setProperty("--rx", `${(0.5 - y) * 6}deg`);
    el.style.setProperty("--ry", `${(x - 0.5) * 8}deg`);
  };

  const onLeave = () => {
    const el = cardRef.current;
    if (!el) return;
    el.style.setProperty("--rx", "0deg");
    el.style.setProperty("--ry", "0deg");
  };

  return (
    <div
      ref={ref}
      className={`hm-card-wrap ${seen ? "is-in" : ""}`}
      style={{ animationDelay: `${(index % 3) * 90}ms` }}
    >
      <article
        ref={cardRef}
        className="hm-card"
        onPointerMove={onMove}
        onPointerLeave={onLeave}
      >
        <div className="hm-card-cover" style={coverStyle(ev)}>
          {d && (
            <div className="hm-date-badge">
              <span className="hm-date-day">{d.getDate()}</span>
              <span className="hm-date-month">
                {d.toLocaleDateString("fr-FR", { month: "short" }).replace(".", "")}
              </span>
            </div>
          )}
          <span className="hm-price-pill">
            {from == null ? "Tarif à venir" : `dès ${formatPrice(from)}`}
          </span>
        </div>
        <div className="hm-card-body">
          <h3 className="hm-card-title">{ev.name}</h3>
          <p className="hm-card-meta">{longDate(d)}</p>
          {ev.location && <p className="hm-card-meta">{ev.location}</p>}
          {ev.description && <p className="hm-card-desc">{ev.description}</p>}
          <button type="button" className="hm-btn hm-btn-sun" onClick={() => onReserve(ev)}>
            Réserver ma place
          </button>
        </div>
      </article>
    </div>
  );
};

const PHONE_RE = /^[+\d][\d\s().-]{6,}\$/;

const ReserveModal = ({ event, demo, onClose }) => {
  const [ticketId, setTicketId] = useState(event.tickets[0].id);
  const [qty, setQty] = useState(1);
  const [form, setForm] = useState({ nom: "", email: "", telephone: "", message: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);
  const [reference, setReference] = useState("");
  const firstRef = useRef(null);

  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    firstRef.current?.focus();
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [onClose]);

  const ticket = event.tickets.find((t) => t.id === ticketId) || event.tickets[0];
  const total = ticket.price == null ? null : ticket.price * qty;

  const update = (field) => (e) => {
    setForm((current) => ({ ...current, [field]: e.target.value }));
    setError("");
  };

  const submit = async (e) => {
    e.preventDefault();
    setError("");

    if (form.nom.trim().length < 2) return setError("Indiquez votre nom complet.");
    if (!/^\S+@\S+\.\S+\$/.test(form.email.trim())) return setError("Adresse e-mail invalide.");
    if (!PHONE_RE.test(form.telephone.trim())) return setError("Numéro de téléphone invalide.");

    setLoading(true);
    try {
      if (demo) {
        await new Promise((resolve) => setTimeout(resolve, 900));
        setReference(`DEMO-${Math.random().toString(36).slice(2, 8).toUpperCase()}`);
      } else {
        const res = await publicApi.post("/public/reservations", {
          eventId: event.id,
          categorieId: ticket.id,
          nomComplet: form.nom.trim(),
          email: form.email.trim(),
          telephone: form.telephone.trim(),
          quantite: qty,
          message: form.message.trim(),
        });
        setReference(String(res.data?.reference || res.data?.id || ""));
      }
      setDone(true);
    } catch (err) {
      setError(
        err.response?.data?.message || "La réservation a échoué. Réessayez dans un instant."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="hm-overlay" onClick={onClose}>
      <div
        className="hm-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="hm-modal-title"
        onClick={(e) => e.stopPropagation()}
      >
        <button type="button" className="hm-modal-close" onClick={onClose} aria-label="Fermer">
          ×
        </button>

        {done ? (
          <div className="hm-done">
            <svg className="hm-check" viewBox="0 0 52 52" aria-hidden="true">
              <circle cx="26" cy="26" r="24" />
              <path d="M15 27l8 8 14-16" />
            </svg>
            <h2 id="hm-modal-title" className="hm-modal-title">Place réservée</h2>
            <p className="hm-done-text">
              {qty} × {ticket.name} pour <strong>{event.name}</strong>. Un e-mail de confirmation
              est envoyé à {form.email.trim()}.
            </p>
            {reference && <p className="hm-ref">Référence : {reference}</p>}
            {demo && <p className="hm-hint">Mode démo : aucune réservation réelle n'a été créée.</p>}
            <button type="button" className="hm-btn hm-btn-sun" onClick={onClose}>
              Terminer
            </button>
          </div>
        ) : (
          <form onSubmit={submit} noValidate>
            <h2 id="hm-modal-title" className="hm-modal-title">Réserver pour {event.name}</h2>
            <p className="hm-modal-sub">{longDate(parseDate(event.date))}</p>

            <fieldset className="hm-fieldset">
              <legend className="hm-label">Type d'entrée</legend>
              <div className="hm-tickets">
                {event.tickets.map((t) => (
                  <label
                    key={t.id}
                    className={`hm-ticket ${t.id === ticketId ? "is-selected" : ""}`}
                  >
                    <input
                      type="radio"
                      name="ticket"
                      value={t.id}
                      checked={t.id === ticketId}
                      onChange={() => setTicketId(t.id)}
                    />
                    <span className="hm-ticket-name">{t.name}</span>
                    <span className="hm-ticket-price">{formatPrice(t.price)}</span>
                  </label>
                ))}
              </div>
            </fieldset>

            <div className="hm-field">
              <span className="hm-label">Nombre de places</span>
              <div className="hm-stepper">
                <button
                  type="button"
                  onClick={() => setQty((q) => Math.max(1, q - 1))}
                  aria-label="Retirer une place"
                  disabled={qty <= 1}
                >
                  −
                </button>
                <output aria-live="polite">{qty}</output>
                <button
                  type="button"
                  onClick={() => setQty((q) => Math.min(10, q + 1))}
                  aria-label="Ajouter une place"
                  disabled={qty >= 10}
                >
                  +
                </button>
              </div>
            </div>

            <div className="hm-field">
              <label className="hm-label" htmlFor="hm-nom">Nom complet</label>
              <input
                id="hm-nom"
                ref={firstRef}
                className="hm-input"
                value={form.nom}
                onChange={update("nom")}
                autoComplete="name"
                required
              />
            </div>

            <div className="hm-row">
              <div className="hm-field">
                <label className="hm-label" htmlFor="hm-email">Adresse e-mail</label>
                <input
                  id="hm-email"
                  type="email"
                  className="hm-input"
                  value={form.email}
                  onChange={update("email")}
                  autoComplete="email"
                  required
                />
              </div>
              <div className="hm-field">
                <label className="hm-label" htmlFor="hm-tel">Téléphone</label>
                <input
                  id="hm-tel"
                  type="tel"
                  className="hm-input"
                  value={form.telephone}
                  onChange={update("telephone")}
                  autoComplete="tel"
                  placeholder="034 00 000 00"
                  required
                />
              </div>
            </div>

            <div className="hm-field">
              <label className="hm-label" htmlFor="hm-msg">Message (facultatif)</label>
              <textarea
                id="hm-msg"
                className="hm-input hm-textarea"
                value={form.message}
                onChange={update("message")}
                maxLength={300}
                rows={2}
              />
            </div>

            <div className="hm-total">
              <span>Total</span>
              <strong>{total == null ? "À confirmer" : formatPrice(total)}</strong>
            </div>

            {error && <p className="hm-error" role="alert">{error}</p>}

            <button type="submit" className="hm-btn hm-btn-sun hm-btn-block" disabled={loading}>
              {loading ? "Réservation en cours…" : "Confirmer la réservation"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
};

/* ------------------------------ Page ------------------------------- */
const FILTERS = [
  { id: "all", label: "Tout" },
  { id: "week", label: "7 jours", days: 7 },
  { id: "month", label: "30 jours", days: 30 },
];

const Index = () => {
  useEffect(() => {
    document.title = `Événements | ${APP_NAME}`;
  }, []);

  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [slow, setSlow] = useState(false);
  const [demo, setDemo] = useState(false);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("all");
  const [selected, setSelected] = useState(null);

  useEffect(() => {
    let alive = true;
    // Le serveur gratuit de Render peut mettre du temps à se réveiller.
    const slowTimer = setTimeout(() => alive && setSlow(true), 6000);

    (async () => {
      try {
        const res = await publicApi.get("/public/events");
        const list = Array.isArray(res.data) ? res.data : res.data?.content || [];
        if (alive) setEvents(list.map(normalize));
      } catch (err) {
        console.warn("API publique indisponible, affichage des données de démonstration.", err.message);
        if (alive) {
          setEvents(DEMO_EVENTS.map(normalize));
          setDemo(true);
        }
      } finally {
        if (alive) setLoading(false);
        clearTimeout(slowTimer);
      }
    })();

    return () => {
      alive = false;
      clearTimeout(slowTimer);
    };
  }, []);

  const upcoming = useMemo(() => {
    const today = startOfToday();
    return events
      .filter((ev) => ev.active)
      .map((ev) => ({ ev, d: parseDate(ev.date) }))
      .filter(({ d }) => d && d >= today)
      .sort((a, b) => a.d - b.d)
      .map(({ ev }) => ev);
  }, [events]);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    const days = FILTERS.find((f) => f.id === filter)?.days;
    const limit = days ? new Date(startOfToday().getTime() + days * 86400000) : null;

    return upcoming.filter((ev) => {
      if (q && !`${ev.name} ${ev.location}`.toLowerCase().includes(q)) return false;
      if (limit && parseDate(ev.date) > limit) return false;
      return true;
    });
  }, [upcoming, query, filter]);

  const featured = upcoming[0];
  const closeModal = useCallback(() => setSelected(null), []);
  const scrollToEvents = () =>
    document.getElementById("evenements")?.scrollIntoView({ behavior: "smooth" });

  return (
    <div className="hm">
      <header className="hm-header">
        <span className="hm-brand">Fort-Event</span>
        <nav className="hm-nav" aria-label="Navigation principale">
          <button type="button" className="hm-nav-link hm-nav-anchor" onClick={scrollToEvents}>
            Événements
          </button>
        </nav>
      </header>

      <section className="hm-hero">
        <div className="hm-sun" aria-hidden="true" />

        <div className="hm-hero-copy">
          <p className="hm-kicker">Sorties, concerts et soirées</p>
          <h1 className="hm-hero-title">
            <span className="hm-line"><span>Le prochain</span></span>
            <span className="hm-line"><span>vybz se réserve</span></span>
            <span className="hm-line"><span>ici.</span></span>
          </h1>
          <p className="hm-hero-sub">
            Les événements publiés par les organisateurs, au même endroit. Choisissez votre
            soirée, réservez votre place en une minute.
          </p>
          <div className="hm-hero-actions">
            <button type="button" className="hm-btn hm-btn-sun" onClick={scrollToEvents}>
              Voir les événements
            </button>
          </div>
        </div>

        {featured && (
          <aside className="hm-featured" aria-label="Prochain événement">
            <p className="hm-featured-tag">Prochain événement</p>
            <h2 className="hm-featured-title">{featured.name}</h2>
            <p className="hm-featured-meta">
              {longDate(parseDate(featured.date))}
              {featured.location ? ` · ${featured.location}` : ""}
            </p>
            <Countdown target={parseDate(featured.date)} />
            <button
              type="button"
              className="hm-btn hm-btn-sun hm-btn-block"
              onClick={() => setSelected(featured)}
            >
              Réserver ma place
            </button>
          </aside>
        )}
      </section>

      <Marquee events={upcoming} />

      <main className="hm-main" id="evenements">
        <div className="hm-toolbar">
          <h2 className="hm-section-title">À l'affiche</h2>
          <div className="hm-controls">
            <input
              type="search"
              className="hm-input hm-search"
              placeholder="Rechercher un événement ou un lieu"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              aria-label="Rechercher un événement ou un lieu"
            />
            <div className="hm-chips" role="group" aria-label="Filtrer par date">
              {FILTERS.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  className={`hm-chip ${filter === f.id ? "is-active" : ""}`}
                  onClick={() => setFilter(f.id)}
                  aria-pressed={filter === f.id}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {demo && (
          <p className="hm-demo">
            Mode démo : le serveur n'a pas renvoyé d'événements publics, voici des exemples.
          </p>
        )}

        {loading ? (
          <>
            <div className="hm-grid" aria-busy="true">
              {[0, 1, 2].map((i) => (
                <div className="hm-skeleton" key={i} />
              ))}
            </div>
            {slow && (
              <p className="hm-slow">
                Le serveur se réveille, cela peut prendre une minute…
              </p>
            )}
          </>
        ) : visible.length === 0 ? (
          <div className="hm-empty">
            <p className="hm-empty-title">Rien à l'affiche pour le moment.</p>
            <p>
              {upcoming.length === 0
                ? "Les organisateurs n'ont pas encore publié d'événement à venir. Revenez bientôt."
                : "Aucun événement ne correspond à votre recherche."}
            </p>
          </div>
        ) : (
          <div className="hm-grid">
            {visible.map((ev, i) => (
              <EventCard key={ev.id} ev={ev} index={i} onReserve={setSelected} />
            ))}
          </div>
        )}
      </main>

      {/* -------------------- Footer -------------------- */}
      <footer className="hm-footer">
        <div className="hm-footer-content">
          <div className="hm-footer-col">
            <span className="hm-brand hm-footer-brand">Fort-Event</span>
            <p className="hm-footer-desc">
              La plateforme de référence pour découvrir et réserver vos meilleures sorties et soirées.
            </p>
          </div>
          <div className="hm-footer-col">
            <h4 className="hm-footer-title">Navigation</h4>
            <button type="button" className="hm-footer-link" onClick={scrollToEvents}>
              Événements à l'affiche
            </button>
          </div>
          <div className="hm-footer-col">
            <h4 className="hm-footer-title">Informations</h4>
            <span className="hm-footer-text">Toamasina, Madagascar</span>
            <span className="hm-footer-text">contact@fort-event.mg</span>
          </div>
        </div>
        <div className="hm-footer-bottom">
          <p>© {new Date().getFullYear()} {APP_NAME}. Tous droits réservés.</p>
        </div>
      </footer>

      {selected && <ReserveModal event={selected} demo={demo} onClose={closeModal} />}
    </div>
  );
};

export default Index;