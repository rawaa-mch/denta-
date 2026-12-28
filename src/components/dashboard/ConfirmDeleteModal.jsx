import { useLangue } from '../../i18n/i18n.jsx';

// Fenêtre (modal) pour confirmer avant de supprimer un élément
function ConfirmDeleteModal({ itemName, itemType, annuler, confirmer }) {
  const { t } = useLangue();

  return (
    <div
      className="appointment-modal-backdrop"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) {
          annuler();
        }
      }}
    >
      <section className="appointment-modal" role="dialog" aria-modal="true" aria-labelledby="delete-modal-title">
        <div className="appointment-modal-heading">
          <div>
            <p className="dashboard-eyebrow">{t('common.confirmation')}</p>
            <h2 id="delete-modal-title">{t('common.confirmDelete')}</h2>
          </div>
          <button type="button" className="modal-close" aria-label={t('common.close')} onClick={annuler}>
            <i className="bi bi-x-lg" aria-hidden="true"></i>
          </button>
        </div>

        {/* Message explicite avant suppression */}
        <p className="confirm-modal-message">
          {t('dash.deleteModal.question')} {t(itemType)} <strong>« {itemName} »</strong> ?
        </p>

        <div className="confirm-modal-warning">
          <i className="bi bi-exclamation-triangle-fill" aria-hidden="true"></i>
          {t('common.deleteWarning')}
        </div>

        <div className="appointment-form-actions">
          <button type="button" className="calendar-today" onClick={annuler}>
            {t('common.cancel')}
          </button>
          <button type="button" className="btn-confirm-delete" onClick={confirmer}>
            <i className="bi bi-trash" aria-hidden="true"></i> {t('common.delete')}
          </button>
        </div>
      </section>
    </div>
  );
}

export default ConfirmDeleteModal;
