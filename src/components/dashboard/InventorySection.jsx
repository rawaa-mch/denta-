import { useState } from 'react';
import { formaterMontant } from './dashboardHelpers';
import { comparerValeurs, exporterCSV } from './dashboardHelpers';
import PaginationBar from './PaginationBar';
import ConfirmDeleteModal from './ConfirmDeleteModal';
import EntityDetails from './EntityDetails';

// Section Gestion du stock (code simple et lisible)
function InventorySection({ inventory, mettreAJourStock }) {
  // États des filtres et de la pagination
  const [activeFilter, definirFiltreActif] = useState('all');
  const [search, definirRecherche] = useState('');
  const [typeFilter, definirFiltreType] = useState('all');
  const [currentPage, definirPageActuelle] = useState(1);
  const [itemsPerPage, definirElementsParPage] = useState(10);

  // États pour l'ajout et la suppression
  const [formOpen, definirFormulaireOuvert] = useState(false);
  const [itemToDelete, definirProduitASupprimer] = useState(null);
  const [itemToEdit, definirProduitAModifier] = useState(null);
  const [itemDetail, definirDetailProduit] = useState(null);
  const [successMessage, definirMessageSucces] = useState('');
  const [formError, definirErreurFormulaire] = useState('');
  const [sortKey, definirTri] = useState('name');

  // États simples pour les champs du formulaire d'ajout
  const [name, definirNom] = useState('');
  const [type, setType] = useState('Matériel dentaire');
  const [quantity, setQuantity] = useState('0');
  const [minimum, setMinimum] = useState('5');
  const [unit, setUnit] = useState('unités');
  const [unitPrice, setUnitPrice] = useState('0');
  const [supplier, setSupplier] = useState('');

  // Déterminer l'état d'un produit : "out" (rupture), "low" (faible), "in" (en stock)
  const obtenirStatutStock = (item) => {
    if (item.quantity === 0) return 'out';
    if (item.quantity <= item.minimum) return 'low';
    return 'in';
  };

  // Calcul des compteurs avec reduce
  const { inStockCount, lowStockCount, outStockCount, totalAssetValue } = inventory.reduce((totals, item) => {
    const status = obtenirStatutStock(item);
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
    const status = obtenirStatutStock(item);
    const matchesStatus =
      activeFilter === 'all' ||
      status === activeFilter ||
      (activeFilter === 'alerts' && (status === 'low' || status === 'out'));

    const text = `${item.name} ${item.type} ${item.sku} ${item.supplier}`.toLowerCase();
    const matchesSearch = !searchLower || text.includes(searchLower);

    return matchesType && matchesStatus && matchesSearch;
  });
  const inventorySortie = [...filteredInventory].sort((a, b) => {
    return comparerValeurs(a[sortKey], b[sortKey]);
  });

  // Pagination : découper la liste filtrée
  const startIndex = (currentPage - 1) * itemsPerPage;
  const visibleInventory = inventorySortie.slice(startIndex, startIndex + itemsPerPage);

  const ouvrirAjoutProduit = () => {
    definirProduitAModifier(null);
    definirNom('');
    setType('Matériel dentaire');
    setQuantity('0');
    setMinimum('5');
    setUnit('unités');
    setUnitPrice('0');
    setSupplier('');
    definirErreurFormulaire('');
    definirFormulaireOuvert(true);
  };

  const ouvrirModificationProduit = (item) => {
    definirProduitAModifier(item);
    definirNom(item.name);
    setType(item.type);
    setQuantity(String(item.quantity));
    setMinimum(String(item.minimum));
    setUnit(item.unit);
    setUnitPrice(String(item.unitPrice));
    setSupplier(item.supplier);
    definirErreurFormulaire('');
    definirFormulaireOuvert(true);
  };

  const exporterStockCSV = () => {
    exporterCSV(
      'stock.csv',
      ['Nom', 'Catégorie', 'SKU', 'Fournisseur', 'Quantité', 'Unité', 'Seuil', 'Prix unitaire'],
      inventorySortie.map((item) => [item.name, item.type, item.sku, item.supplier, item.quantity, item.unit, item.minimum, item.unitPrice])
    );
  };

  // Modifier la quantité (+1 ou -1)
  const modifierQuantiteStock = (itemId, adjustment) => {
    const updated = inventory.map((item) => {
      if (item.id === itemId) {
        return { ...item, quantity: Math.max(0, item.quantity + adjustment) };
      }
      return item;
    });
    mettreAJourStock(updated);
  };

  // Ajouter un produit
  const enregistrerProduit = (e) => {
    e.preventDefault();
    const quantityNumber = Number(quantity);
    const minimumNumber = Number(minimum);
    const priceNumber = Number(unitPrice);
    if (!name.trim() || !supplier.trim() || !Number.isFinite(quantityNumber) || quantityNumber < 0
      || !Number.isInteger(quantityNumber) || !Number.isFinite(minimumNumber) || minimumNumber < 0
      || !Number.isInteger(minimumNumber) || !Number.isFinite(priceNumber) || priceNumber < 0) {
      definirErreurFormulaire('Vérifiez le nom, le fournisseur, la quantité, le seuil et le prix.');
      return;
    }

    const id = itemToEdit ? itemToEdit.id : Date.now();
    const newProduct = {
      ...(itemToEdit || {}),
      id,
      name: name.trim(),
      type,
      sku: itemToEdit ? itemToEdit.sku : `DNT-${String(id).slice(-5)}`,
      supplier: supplier.trim(),
      quantity: quantityNumber,
      minimum: minimumNumber,
      unit,
      unitPrice: priceNumber,
    };

    mettreAJourStock(itemToEdit
      ? inventory.map((item) => item.id === itemToEdit.id ? newProduct : item)
      : [...inventory, newProduct]);
    definirMessageSucces(itemToEdit
      ? `Le produit « ${newProduct.name} » a bien été modifié.`
      : `Le produit « ${newProduct.name} » a bien été ajouté.`);
    definirFormulaireOuvert(false);
    definirProduitAModifier(null);
  };

  // Supprimer un produit après confirmation
  const confirmerSuppression = () => {
    if (!itemToDelete) return;

    const updated = inventory.filter((item) => item.id !== itemToDelete.id);
    mettreAJourStock(updated);

    const remainingCount = filteredInventory.length - 1;
    const maxPage = Math.max(1, Math.ceil(remainingCount / itemsPerPage));
    if (currentPage > maxPage) {
      definirPageActuelle(maxPage);
    }

    definirMessageSucces(`Le produit « ${itemToDelete.name} » a bien été supprimé.`);
    definirProduitASupprimer(null);
  };

  const filterTabs = [
    { id: 'all', label: 'Tous les produits', count: inventory.length },
    { id: 'in', label: 'En stock', count: inStockCount },
    { id: 'alerts', label: 'Alertes', count: alertsCount },
  ];

  const totalItems = inventory.length || 1;

  if (itemDetail) {
    const item = inventory.find((product) => product.id === itemDetail.id) || itemDetail;
    return (
      <section className="inventory-page">
        <EntityDetails
          title={item.name}
          subtitle={`Référence ${item.sku} · ${item.type}`}
          fields={[
            { label: 'Catégorie', value: item.type },
            { label: 'SKU', value: item.sku },
            { label: 'Fournisseur', value: item.supplier },
            { label: 'Quantité', value: `${item.quantity} ${item.unit}` },
            { label: 'Seuil d’alerte', value: item.minimum },
            { label: 'Prix unitaire', value: formaterMontant(item.unitPrice) },
            { label: 'Valeur totale', value: formaterMontant(item.quantity * item.unitPrice) },
            { label: 'Statut', value: { in: 'En stock', low: 'Stock faible', out: 'Rupture' }[obtenirStatutStock(item)] },
          ]}
          onBack={() => definirDetailProduit(null)}
          onEdit={() => { definirDetailProduit(null); ouvrirModificationProduit(item); }}
          onDelete={() => { definirDetailProduit(null); definirProduitASupprimer(item); }}
        />
        {itemToDelete && (
          <ConfirmDeleteModal itemName={itemToDelete.name} itemType="le produit"
            annuler={() => definirProduitASupprimer(null)} confirmer={confirmerSuppression} />
        )}
      </section>
    );
  }
  return (
    <section className="inventory-page">
      <header className="inventory-heading">
        <div>
          <p className="dashboard-eyebrow">GESTION DES FOURNITURES</p>
          <h1>Gestion du stock</h1>
          <p>Suivez les médicaments et le matériel dentaire disponibles.</p>
        </div>
        <button className="dashboard-primary-button" onClick={ouvrirAjoutProduit}>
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
          <button type="button" className="delete-success-close" aria-label="Fermer le message" onClick={() => definirMessageSucces('')}>
            <i className="bi bi-x-lg" aria-hidden="true"></i>
          </button>
        </div>
      )}

      <section className="inventory-summary" aria-label="Résumé du stock">
        <article className="inventory-summary-card">
          <span className="inventory-summary-icon asset-icon"><i className="bi bi-currency-exchange" aria-hidden="true"></i></span>
          <div><span>Valeur du stock</span><strong>{formaterMontant(totalAssetValue)}</strong></div>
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
          <button onClick={() => { definirFiltreActif('alerts'); definirPageActuelle(1); }}>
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
                definirFiltreActif(tab.id);
                definirPageActuelle(1);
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
                definirRecherche(e.target.value);
                definirPageActuelle(1);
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
                definirFiltreType(e.target.value);
                definirPageActuelle(1);
              }}
              aria-label="Filtrer par catégorie"
            >
              <option value="all">Toutes les catégories</option>
              <option value="Médicaments">Médicaments</option>
              <option value="Matériel dentaire">Matériel dentaire</option>
            </select>
          </label>
          <label className="inventory-type-filter">
            <i className="bi bi-sort-down" aria-hidden="true"></i>
            <select value={sortKey} onChange={(e) => definirTri(e.target.value)} aria-label="Trier les produits par">
              <option value="name">Nom</option>
              <option value="type">Catégorie</option>
              <option value="quantity">Quantité</option>
              <option value="unitPrice">Prix unitaire</option>
            </select>
          </label>
          <button type="button" className="calendar-today" onClick={exporterStockCSV}>
            <i className="bi bi-download" aria-hidden="true"></i> Exporter CSV
          </button>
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
                const status = obtenirStatutStock(item);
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
                        <button onClick={() => modifierQuantiteStock(item.id, -1)} disabled={item.quantity === 0} aria-label={`Retirer une unité de ${item.name}`}>
                          <i className="bi bi-dash" aria-hidden="true"></i>
                        </button>
                        <strong>{item.quantity}</strong><span>{item.unit}</span>
                        <button onClick={() => modifierQuantiteStock(item.id, 1)} aria-label={`Ajouter une unité à ${item.name}`}>
                          <i className="bi bi-plus" aria-hidden="true"></i>
                        </button>
                      </div>
                    </td>
                    <td><span className={`inventory-status status-${status}`}><i></i>{statusLabels[status]}</span></td>
                    <td className="inventory-value">{formaterMontant(item.quantity * item.unitPrice)}</td>
                    <td>
                      <button type="button" className="text-button" onClick={() => definirDetailProduit(item)}>Détails</button>
                      <button type="button" className="btn-edit-row" onClick={() => ouvrirModificationProduit(item)}>
                        <i className="bi bi-pencil" aria-hidden="true"></i>Modifier
                      </button>
                      <button type="button" className="btn-delete-row" onClick={() => definirProduitASupprimer(item)}>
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
                        <button className="text-button" onClick={() => definirFormulaireOuvert(true)}>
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
            changerPage={definirPageActuelle}
            changerNombreParPage={(value) => {
              definirElementsParPage(value);
              definirPageActuelle(1);
            }}
          />
        </div>
      </section>

      {formOpen && (
        <div className="appointment-modal-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) { definirFormulaireOuvert(false); definirProduitAModifier(null); } }}>
          <section className="appointment-modal inventory-modal" role="dialog" aria-modal="true" aria-labelledby="inventory-form-title">
            <div className="appointment-modal-heading">
              <div><p className="dashboard-eyebrow">GESTION DU STOCK</p><h2 id="inventory-form-title">{itemToEdit ? 'Modifier un produit' : 'Ajouter un produit'}</h2></div>
              <button type="button" className="modal-close" aria-label="Fermer" onClick={() => { definirFormulaireOuvert(false); definirProduitAModifier(null); }}><i className="bi bi-x-lg" aria-hidden="true"></i></button>
            </div>
            <p className="appointment-form-date">Renseignez les informations de l’article et son seuil d’alerte.</p>
            <form noValidate onSubmit={enregistrerProduit}>
              <label>Nom du produit<input value={name} onChange={(e) => definirNom(e.target.value)} required autoFocus placeholder="Ex. Gants nitrile" /></label>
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
              {formError && <p className="billing-form-error" role="alert">{formError}</p>}
              <div className="appointment-form-actions">
                <button type="button" className="calendar-today" onClick={() => { definirFormulaireOuvert(false); definirProduitAModifier(null); }}>Annuler</button>
                <button type="submit" className="dashboard-primary-button"><i className="bi bi-plus-lg" aria-hidden="true"></i>{itemToEdit ? 'Enregistrer les modifications' : 'Ajouter au stock'}</button>
              </div>
            </form>
          </section>
        </div>
      )}

      {itemToDelete && (
        <ConfirmDeleteModal
          itemName={itemToDelete.name}
          itemType="le produit"
          annuler={() => definirProduitASupprimer(null)}
          confirmer={confirmerSuppression}
        />
      )}
    </section>
  );
}

export default InventorySection;
