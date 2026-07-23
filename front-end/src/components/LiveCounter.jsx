import "./websocket.css";

const formatPrice = (value) => {
  const amount = Number(value || 0);
  return `${new Intl.NumberFormat("fr-FR").format(amount)} Ar`;
};

const LiveCounter = ({ categories = [] }) => {
  if (!categories.length) {
    return <div className="empty-state">Aucune categorie configuree pour cet evenement.</div>;
  }

  return (
    <div className="live-counter-grid">
      {categories.map((category) => {
        const id = category.id || category.categorieId;
        const name = category.nom || category.name || "Categorie";
        const price = Number(category.prix ?? category.price ?? 0);
        const count = Number(category.nombreEntrees ?? category.count ?? 0);
        const capacity = Number(category.capacite ?? category.capacity ?? 0);
        const revenue = Number(category.revenuCategorie ?? category.revenue ?? count * price);
        const color = category.couleur || category.deviceCode || "#2563eb";
        const hasCapacity = capacity > 0;
        const percent = hasCapacity ? Math.min(100, (count / capacity) * 100) : 0;
        const progressClass = percent >= 100 ? "danger" : percent >= 80 ? "warning" : "";

        return (
          <article className="live-counter-card" key={id || name}>
            <div className="live-counter-accent" style={{ backgroundColor: color }} />
            <div className="live-counter-header">
              <h3 className="live-counter-title">{name}</h3>
              <span className="live-counter-price-tag">{formatPrice(price)}</span>
            </div>
            <div className="live-counter-main">
              <span className="live-counter-value">{count}</span>
              <span className="live-counter-unit">entrees</span>
            </div>
            <div className="live-counter-revenue">{formatPrice(revenue)} generes</div>
            <div className="live-capacity-container">
              {hasCapacity ? (
                <>
                  <div className={`live-capacity-text ${count >= capacity ? "full" : ""}`}>
                    <span>Capacite: {count}/{capacity}</span>
                    <span>{count >= capacity ? "Complet" : `${Math.max(0, capacity - count)} restants`}</span>
                  </div>
                  <div className="live-capacity-progress-bg">
                    <div
                      className={`live-capacity-progress-bar ${progressClass}`}
                      style={{ width: `${percent}%`, backgroundColor: progressClass ? undefined : color }}
                    />
                  </div>
                </>
              ) : (
                <div className="live-capacity-text">Capacite illimitee</div>
              )}
            </div>
          </article>
        );
      })}
    </div>
  );
};

export default LiveCounter;
