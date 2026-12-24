// Barre de pagination simple : choisir 10, 25 ou 50 éléments par page
function PaginationBar({ page, totalItems, itemsPerPage, onPageChange, onItemsPerPageChange }) {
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
        Afficher
        <select
          value={itemsPerPage}
          onChange={(e) => onItemsPerPageChange(Number(e.target.value))}
          aria-label="Éléments par page"
        >
          <option value={10}>10</option>
          <option value={25}>25</option>
          <option value={50}>50</option>
        </select>
        éléments / page
      </label>

      <span>Affichage de {start} à {end} sur {totalItems}</span>

      {/* Boutons Précédent et Suivant */}
      <div className="pagination-controls">
        <button
          type="button"
          className="pagination-btn"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
        >
          <i className="bi bi-chevron-left" aria-hidden="true"></i> Précédent
        </button>

        <span className="pagination-page-info">Page {page} / {totalPages}</span>

        <button
          type="button"
          className="pagination-btn"
          disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)}
        >
          Suivant <i className="bi bi-chevron-right" aria-hidden="true"></i>
        </button>
      </div>
    </div>
  );
}

export default PaginationBar;
