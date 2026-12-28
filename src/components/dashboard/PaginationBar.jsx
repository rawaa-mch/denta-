import { useLangue } from '../../i18n/i18n.jsx';

// Barre de pagination simple : choisir 10, 25 ou 50 éléments par page
function PaginationBar({ page, totalItems, itemsPerPage, changerPage, changerNombreParPage }) {
  const { t } = useLangue();
  // Si le tableau est vide, on n'affiche pas la pagination
  if (totalItems === 0) {
    return null;
  }

  // Calcul du nombre total de pages
  const totalPages = Math.max(1, Math.ceil(totalItems / itemsPerPage));
  const start = (page - 1) * itemsPerPage + 1;
  const end = Math.min(page * itemsPerPage, totalItems);

  return (
    <div className="pagination-bar">
      {/* Choix du nombre d'éléments par page */}
      <label className="pagination-size">
        {t('common.show')}
        <select
          value={itemsPerPage}
          onChange={(e) => changerNombreParPage(Number(e.target.value))}
          aria-label={t('dash.pagination.itemsPerPageAria')}
        >
          <option value={10}>10</option>
          <option value={25}>25</option>
          <option value={50}>50</option>
        </select>
        {t('common.itemsPerPage')}
      </label>

      <span>{t('dash.pagination.showing')} {start} {t('dash.pagination.to')} {end} {t('dash.pagination.of')} {totalItems}</span>

      {/* Boutons Précédent et Suivant */}
      <div className="pagination-controls">
        <button
          type="button"
          className="pagination-btn"
          disabled={page <= 1}
          onClick={() => changerPage(page - 1)}
        >
          <i className="bi bi-chevron-left" aria-hidden="true"></i> {t('common.prev')}
        </button>

        <span className="pagination-page-info">{t('common.page')} {page} / {totalPages}</span>

        <button
          type="button"
          className="pagination-btn"
          disabled={page >= totalPages}
          onClick={() => changerPage(page + 1)}
        >
          {t('common.next')} <i className="bi bi-chevron-right" aria-hidden="true"></i>
        </button>
      </div>
    </div>
  );
}

export default PaginationBar;
