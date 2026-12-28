import { useLangue } from '../../i18n/i18n.jsx';

function EntityDetails({ title, subtitle, fields, onBack, onEdit, onDelete }) {
  const { t } = useLangue();

  return (
    <section className="entity-detail-page" aria-label={`${t('dash.details.ariaLabel')} ${t(title)}`}>
      <div className="entity-detail-actions">
        <button type="button" className="calendar-today" onClick={onBack}>
          <i className="bi bi-arrow-left" aria-hidden="true"></i> {t('common.back')}
        </button>
        <div>
          <button type="button" className="btn-edit-row" onClick={onEdit}>
            <i className="bi bi-pencil" aria-hidden="true"></i> {t('common.edit')}
          </button>
          <button type="button" className="btn-delete-row" onClick={onDelete}>
            <i className="bi bi-trash" aria-hidden="true"></i> {t('common.delete')}
          </button>
          <button type="button" className="dashboard-primary-button" onClick={() => window.print()}>
            <i className="bi bi-file-earmark-pdf" aria-hidden="true"></i> {t('common.pdf')}
          </button>
        </div>
      </div>
      <article className="dashboard-panel entity-detail-card">
        <p className="dashboard-eyebrow">{t('common.detailSheet')}</p>
        <h1>{t(title)}</h1>
        {subtitle && <p className="entity-detail-subtitle">{t(subtitle)}</p>}
        <dl>
          {fields.map(({ label, value }) => (
            <div key={label}>
              <dt>{t(label)}</dt>
              <dd>{value === null || value === undefined || value === '' ? '—' : value}</dd>
            </div>
          ))}
        </dl>
      </article>
    </section>
  );
}

export default EntityDetails;
