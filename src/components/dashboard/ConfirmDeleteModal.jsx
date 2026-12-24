// Fenêtre (modal) pour confirmer avant de supprimer un élément
function ConfirmDeleteModal({ itemName, itemType, onCancel, onConfirm }) {
  return (
    <div
      className="appointment-modal-backdrop"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) {
          onCancel();
        }
      }}
    >
      <section className="appointment-modal" role="dialog" aria-modal="true" aria-labelledby="delete-modal-title">
        <div className="appointment-modal-heading">
          <div>
            <p className="dashboard-eyebrow">CONFIRMATION</p>
            <h2 id="delete-modal-title">Confirmer la suppression</h2>
          </div>
          <button type="button" className="modal-close" aria-label="Fermer" onClick={onCancel}>
            <i className="bi bi-x-lg" aria-hidden="true"></i>
          </button>
        </div>

        {/* Message explicite avant suppression */}
        <p className="confirm-modal-message">
          Voulez-vous vraiment supprimer {itemType} <strong>« {itemName} »</strong> ?
        </p>

        <div className="confirm-modal-warning">
          <i className="bi bi-exclamation-triangle-fill" aria-hidden="true"></i>
          Attention : cette action est définitive et ne peut pas être annulée.
        </div>

        <div className="appointment-form-actions">
          <button type="button" className="calendar-today" onClick={onCancel}>
            Annuler
          </button>
          <button type="button" className="btn-confirm-delete" onClick={onConfirm}>
            <i className="bi bi-trash" aria-hidden="true"></i> Supprimer
          </button>
        </div>
      </section>
    </div>
  );
}

export default ConfirmDeleteModal;
