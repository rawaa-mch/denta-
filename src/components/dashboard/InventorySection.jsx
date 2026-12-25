import { useState } from 'react';
import { formatCurrency } from './dashboardHelpers';
import PaginationBar from './PaginationBar';
import ConfirmDeleteModal from './ConfirmDeleteModal';

// Section Gestion du stock (code simple et lisible)
function InventorySection({ inventory, onInventoryChange }) {
  // États des filtres et de la pagination
  const [activeFilter, setActiveFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);

  // États pour l'ajout et la suppression
  const [formOpen, setFormOpen] = useState(false);
  const [itemToDelete, setItemToDelete] = useState(null);
  const [successMessage, setSuccessMessage] = useState('');

  // États simples pour les champs du formulaire d'ajout
  const [name, setName] = useState('');
  const [type, setType] = useState('Matériel dentaire');
  const [quantity, setQuantity] = useState('0');
  const [minimum, setMinimum] = useState('5');
  const [unit, setUnit] = useState('unités');
  const [unitPrice, setUnitPrice] = useState('0');
  const [supplier, setSupplier] = useState('');

  // Déterminer l'état d'un produit : "out" (rupture), "low" (faible), "in" (en stock)
  const getStatus = (item) => {
    if (item.quantity === 0) return 'out';
    if (item.quantity <= item.minimum) return 'low';
    return 'in';
  };

  // Calcul des compteurs avec reduce
  const { inStockCount, lowStockCount, outStockCount, totalAssetValue } = inventory.reduce((totals, item) => {
    const status = getStatus(item);
    totals.totalAssetValue += item.quantity * item.unitPrice;
    if (status === 'in') totals.inStockCount++;
    if (status === 'low') totals.lowStockCount++;
    if (status === 'out') totals.outStockCount++;
    return totals;
  }, { inStockCount: 0, lowStockCount: 0, outStockCount: 0, totalAssetValue: 0 });

  const alertsCount = lowStockCount + outStockCount;

  // Filtrer les produits
  const searchLower = search.trim().toLowerCase();
  const filteredInventory = inventory.filter((item) => {
    const matchesType = typeFilter === 'all' || item.type === typeFilter;
    const status = getStatus(item);
    const matchesStatus =
      activeFilter === 'all' ||
      status === activeFilter ||
      (activeFilter === 'alerts' && (status === 'low' || status === 'out'));

    const text = `${item.name} ${item.type} ${item.sku} ${item.supplier}`.toLowerCase();
    const matchesSearch = !searchLower || text.includes(searchLower);

    return matchesType && matchesStatus && matchesSearch;
  });

  // Pagination : découper la liste filtrée
  const startIndex = (currentPage - 1) * itemsPerPage;
  const visibleInventory = filteredInventory.slice(startIndex, startIndex + itemsPerPage);

  // Modifier la quantité (+1 ou -1)
  const changeQuantity = (itemId, adjustment) => {
    const updated = inventory.map((item) => {
      if (item.id === itemId) {
        return { ...item, quantity: Math.max(0, item.quantity + adjustment) };
      }
      return item;
    });
    onInventoryChange(updated);
  };

  // Ajouter un produit
  const handleAddProduct = (e) => {
    e.preventDefault();
    if (!name.trim() || !supplier.trim()) return;

    const id = Date.now();
    const newProduct = {
      id,
      name: name.trim(),
      type,
      sku: `DNT-${String(id).slice(-5)}`,
      supplier: supplier.trim(),
      quantity: Number(quantity),
      minimum: Number(minimum),
      unit,
      unitPrice: Number(unitPrice),
    };

    onInventoryChange([...inventory, newProduct]);
    setSuccessMessage(`Le produit « ${newProduct.name} » a bien été ajouté.`);
    setFormOpen(false);
    setName('');
    setSupplier('');
    setQuantity('0');
    setMinimum('5');
    setUnitPrice('0');
  };

  // Supprimer un produit après confirmation
  const confirmDelete = () => {
    if (!itemToDelete) return;

    const updated = inventory.filter((item) => item.id !== itemToDelete.id);
    onInventoryChange(updated);

    const remainingCount = filteredInventory.length - 1;
    const maxPage = Math.max(1, Math.ceil(remainingCount / itemsPerPage));
    if (currentPage > maxPage) {
      setCurrentPage(maxPage);
    }

    setSuccessMessage(`Le produit « ${itemToDelete.name} » a bien été supprimé.`);
    setItemToDelete(null);
  };

  const filterTabs = [
    { id: 'all', label: 'Tous les produits', count: inventory.length },
    { id: 'in', label: 'En stock', count: inStockCount },
    { id: 'alerts', label: 'Alertes', count: alertsCount },
  ];

  const totalItems = inventory.length || 1;

  return (
    <section className="inventory-page">
      <header className="inventory-heading">
        <div>
          <p className="dashboard-eyebrow">GESTION DES FOURNITURES</p>
          <h1>Gestion du stock</h1>
          <p>Suivez les médicaments et le matériel dentaire disponibles.</p>
        </div>
        <button className="dashboard-primary-button" onClick={() => setFormOpen(true)}>
          <i className="bi bi-plus-lg" aria-hidden="true"></i>
          Nouveau produit
        </button>
      </header>

      {successMessage && (
        <div className="delete-success-banner" role="status">
          <span>
            <i className="bi bi-check-circle-fill" aria-hidden="true"></i>
            {successMessage}
          </span>
          <button type="button" className="delete-success-close" aria-label="Fermer le message" onClick={() => setSuccessMessage('')}>
            <i className="bi bi-x-lg" aria-hidden="true"></i>
          </button>
        </div>
      )}

      <section className="inventory-summary" aria-label="Résumé du stock">
        <article className="inventory-summary-card">
          <span className="inventory-summary-icon asset-icon"><i className="bi bi-currency-exchange" aria-hidden="true"></i></span>
          <div><span>Valeur du stock</span><strong>{formatCurrency(totalAssetValue)}</strong></div>
        </article>
        <article className="inventory-summary-card">
          <span className="inventory-summary-icon product-icon"><i className="bi bi-box-seam" aria-hidden="true"></i></span>
          <div><span>Produits référencés</span><strong>{inventory.length} <small>produits</small></strong></div>
        </article>
        <article className="inventory-alert-card">
          <span className="inventory-summary-icon alert-icon"><i className="bi bi-exclamation-triangle" aria-hidden="true"></i></span>
          <div>
            <strong>{alertsCount} alertes de stock</strong>
            <span>{lowStockCount} faible · {outStockCount} en rupture</span>
          </div>
        </article>
      </section>

      <div className="inventory-stock-overview" aria-label="Répartition des produits">
        <div className="inventory-stock-bar">
          <span className="stock-bar-in" style={{ width: `${inventory.length ? (inStockCount / totalItems) * 100 : 0}%` }}></span>
          <span className="stock-bar-low" style={{ width: `${inventory.length ? (lowStockCount / totalItems) * 100 : 0}%` }}></span>
          <span className="stock-bar-out" style={{ width: `${inventory.length ? (outStockCount / totalItems) * 100 : 0}%` }}></span>
        </div>
        <div className="inventory-stock-legend">
          <span><i className="status-dot dot-in"></i>En stock : {inStockCount}</span>
          <span><i className="status-dot dot-low"></i>Stock faible : {lowStockCount}</span>
          <span><i className="status-dot dot-out"></i>Rupture : {outStockCount}</span>
        </div>
      </div>

      {alertsCount > 0 && (
        <div className="inventory-alert-banner" role="status">
          <i className="bi bi-exclamation-circle" aria-hidden="true"></i>
          <span><strong>Vérifiez les niveaux de stock.</strong> {alertsCount} produit(s) nécessitent un réapprovisionnement.</span>
          <button onClick={() => { setActiveFilter('alerts'); setCurrentPage(1); }}>
            Voir les alertes <i className="bi bi-arrow-right" aria-hidden="true"></i>
          </button>
        </div>
      )}

      <section className="inventory-panel">
        <div className="inventory-tabs" role="tablist" aria-label="Filtrer les produits par état">
          {filterTabs.map((tab) => (
            <button
              className={`inventory-tab ${activeFilter === tab.id ? 'is-active' : ''}`}
              role="tab"
              aria-selected={activeFilter === tab.id}
              key={tab.id}
              onClick={() => {
                setActiveFilter(tab.id);
                setCurrentPage(1);
              }}
            >
              {tab.label}<span>{tab.count}</span>
            </button>
          ))}
        </div>

        <div className="inventory-toolbar">
          <label className="inventory-search">
            <i className="bi bi-search" aria-hidden="true"></i>
            <input
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setCurrentPage(1);
              }}
              placeholder="Rechercher un produit, SKU ou fournisseur..."
              aria-label="Rechercher dans le stock"
            />
          </label>
          <label className="inventory-type-filter">
            <i className="bi bi-filter" aria-hidden="true"></i>
            <select
              value={typeFilter}
              onChange={(e) => {
                setTypeFilter(e.target.value);
                setCurrentPage(1);
              }}
              aria-label="Filtrer par catégorie"
            >
              <option value="all">Toutes les catégories</option>
              <option value="Médicaments">Médicaments</option>
              <option value="Matériel dentaire">Matériel dentaire</option>
            </select>
          </label>
        </div>

        <div className="inventory-table-wrap">
          <table className="inventory-table">
            <thead>
              <tr>
                <th>Produit</th>
                <th>Catégorie</th>
                <th>SKU</th>
                <th>Fournisseur</th>
                <th>Quantité</th>
                <th>Statut</th>
                <th>Valeur</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {visibleInventory.map((item) => {
                const status = getStatus(item);
                const statusLabels = { in: 'En stock', low: 'Stock faible', out: 'Rupture' };

                return (
                  <tr key={item.id}>
                    <td>
                      <span className={`inventory-product-icon ${item.type === 'Médicaments' ? 'medicine-product' : 'supply-product'}`}>
                        <i className={`bi ${item.type === 'Médicaments' ? 'bi-capsule' : 'bi-box2'}`} aria-hidden="true"></i>
                      </span>
                      <strong>{item.name}</strong>
                    </td>
                    <td>{item.type}</td>
                    <td className="inventory-sku">{item.sku}</td>
                    <td><i className="bi bi-building inventory-vendor-icon" aria-hidden="true"></i>{item.supplier}</td>
                    <td>
                      <div className="inventory-quantity-control">
                        <button onClick={() => changeQuantity(item.id, -1)} disabled={item.quantity === 0} aria-label={`Retirer une unité de ${item.name}`}>
                          <i className="bi bi-dash" aria-hidden="true"></i>
                        </button>
                        <strong>{item.quantity}</strong><span>{item.unit}</span>
                        <button onClick={() => changeQuantity(item.id, 1)} aria-label={`Ajouter une unité à ${item.name}`}>
                          <i className="bi bi-plus" aria-hidden="true"></i>
                        </button>
                      </div>
                    </td>
                    <td><span className={`inventory-status status-${status}`}><i></i>{statusLabels[status]}</span></td>
                    <td className="inventory-value">{formatCurrency(item.quantity * item.unitPrice)}</td>
                    <td>
                      <button type="button" className="btn-delete-row" onClick={() => setItemToDelete(item)}>
                        <i className="bi bi-trash" aria-hidden="true"></i>Supprimer
                      </button>
                    </td>
                  </tr>
                );
              })}

              {filteredInventory.length === 0 && (
                <tr>
                  <td className="inventory-empty" colSpan="8">
                    <div>
                      <i className={`bi ${inventory.length ? 'bi-search' : 'bi-box-seam'}`} aria-hidden="true"></i>
                      <span>
                        {inventory.length
                          ? 'Aucun produit ne correspond à ces filtres.'
                          : 'Votre stock est vide. Ajoutez les produits de votre cabinet.'}
                      </span>
                      {!inventory.length && (
                        <button className="text-button" onClick={() => setFormOpen(true)}>
                          Ajouter un produit <i className="bi bi-arrow-right" aria-hidden="true"></i>
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="inventory-table-footer">
          <PaginationBar
            page={currentPage}
            totalItems={filteredInventory.length}
            itemsPerPage={itemsPerPage}
            onPageChange={setCurrentPage}
            onItemsPerPageChange={(value) => {
              setItemsPerPage(value);
              setCurrentPage(1);
            }}
          />
        </div>
      </section>

      {formOpen && (
        <div className="appointment-modal-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) setFormOpen(false); }}>
          <section className="appointment-modal inventory-modal" role="dialog" aria-modal="true" aria-labelledby="inventory-form-title">
            <div className="appointment-modal-heading">
              <div><p className="dashboard-eyebrow">GESTION DU STOCK</p><h2 id="inventory-form-title">Ajouter un produit</h2></div>
              <button type="button" className="modal-close" aria-label="Fermer" onClick={() => setFormOpen(false)}><i className="bi bi-x-lg" aria-hidden="true"></i></button>
            </div>
            <p className="appointment-form-date">Renseignez les informations de l’article et son seuil d’alerte.</p>
            <form onSubmit={handleAddProduct}>
              <label>Nom du produit<input value={name} onChange={(e) => setName(e.target.value)} required autoFocus placeholder="Ex. Gants nitrile" /></label>
              <label>
                Catégorie
                <select value={type} onChange={(e) => setType(e.target.value)}>
                  <option>Médicaments</option>
                  <option>Matériel dentaire</option>
                </select>
              </label>
              <div className="appointment-form-row">
                <label>Quantité initiale<input type="number" min="0" step="1" value={quantity} onChange={(e) => setQuantity(e.target.value)} required /></label>
                <label>Seuil d’alerte<input type="number" min="0" step="1" value={minimum} onChange={(e) => setMinimum(e.target.value)} required /></label>
              </div>
              <div className="appointment-form-row">
                <label>
                  Unité
                  <select value={unit} onChange={(e) => setUnit(e.target.value)}>
                    <option>unités</option>
                    <option>boîtes</option>
                    <option>flacons</option>
                    <option>tubes</option>
                  </select>
                </label>
                <label>Prix unitaire (DH)<input type="number" min="0" step="0.01" value={unitPrice} onChange={(e) => setUnitPrice(e.target.value)} required /></label>
              </div>
              <label>Fournisseur<input value={supplier} onChange={(e) => setSupplier(e.target.value)} required placeholder="Nom du fournisseur" /></label>
              <div className="appointment-form-actions">
                <button type="button" className="calendar-today" onClick={() => setFormOpen(false)}>Annuler</button>
                <button type="submit" className="dashboard-primary-button"><i className="bi bi-plus-lg" aria-hidden="true"></i>Ajouter au stock</button>
              </div>
            </form>
          </section>
        </div>
      )}

      {itemToDelete && (
        <ConfirmDeleteModal
          itemName={itemToDelete.name}
          itemType="le produit"
          onCancel={() => setItemToDelete(null)}
          onConfirm={confirmDelete}
        />
      )}
    </section>
  );
}

export default InventorySection;
