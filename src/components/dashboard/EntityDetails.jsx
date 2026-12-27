function EntityDetails({ title, subtitle, fields, onBack, onEdit, onDelete }) {
  return (
    <section className="entity-detail-page" aria-label={`Détails : ${title}`}>
      <div className="entity-detail-actions">
        <button type="button" className="calendar-today" onClick={onBack}>
          <i className="bi bi-arrow-left" aria-hidden="true"></i> Retour à la liste
        </button>
        <div>
          <button type="button" className="btn-edit-row" onClick={onEdit}>
            <i className="bi bi-pencil" aria-hidden="true"></i> Modifier
          </button>
          <button type="button" className="btn-delete-row" onClick={onDelete}>
            <i className="bi bi-trash" aria-hidden="true"></i> Supprimer
          </button>
          <button type="button" className="dashboard-primary-button" onClick={() => window.print()}>
            <i className="bi bi-file-earmark-pdf" aria-hidden="true"></i> Exporter en PDF
          </button>
        </div>
      </div>
      <article className="dashboard-panel entity-detail-card">
        <p className="dashboard-eyebrow">FICHE DÉTAILLÉE</p>
        <h1>{title}</h1>
        {subtitle && <p className="entity-detail-subtitle">{subtitle}</p>}
        <dl>
          {fields.map(({ label, value }) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{value === null || value === undefined || value === '' ? '—' : value}</dd>
            </div>
          ))}
        </dl>
      </article>
    </section>
  );
}

export default EntityDetails;
