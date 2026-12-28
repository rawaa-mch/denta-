import { useState } from 'react';
import { formaterMontant } from './dashboardHelpers';
import { comparerValeurs, exporterCSV } from './dashboardHelpers';
import PaginationBar from './PaginationBar';
import ConfirmDeleteModal from './ConfirmDeleteModal';
import EntityDetails from './EntityDetails';
import { useLangue } from '../../i18n/i18n.jsx';

// Section Gestion du stock (code simple et lisible)
function InventorySection({ inventory, mettreAJourStock }) {
  const { t } = useLangue();
  const typeLibelle = (type) => type === 'Médicaments'
    ? t('dash.inventory.medications') : t('dash.inventory.dentalSupplies');
  const unitLibelle = (unit) => unit === 'unités' ? t('dash.inventory.units')
    : unit === 'boîtes' ? t('dash.inventory.boxes')
      : unit === 'flacons' ? t('dash.inventory.bottles')
        : unit === 'tubes' ? t('dash.inventory.tubes') : unit;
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
      [t('common.name'), t('dash.inventory.category'), 'SKU', t('dash.inventory.supplier'), t('dash.inventory.quantity'), t('dash.inventory.unit'), t('dash.inventory.threshold'), t('dash.inventory.unitPrice')],
      inventorySortie.map((item) => [item.name, typeLibelle(item.type), item.sku, item.supplier, item.quantity, unitLibelle(item.unit), item.minimum, item.unitPrice])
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
      definirErreurFormulaire(t('dash.inventory.formError'));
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
      ? `${t('dash.inventory.updatedPrefix')} « ${newProduct.name} »${t('dash.inventory.updatedSuffix')}`
      : `${t('dash.inventory.addedPrefix')} « ${newProduct.name} »${t('dash.inventory.addedSuffix')}`);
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

    definirMessageSucces(`${t('dash.inventory.deletedPrefix')} « ${itemToDelete.name} »${t('dash.inventory.deletedSuffix')}`);
    definirProduitASupprimer(null);
  };

  const filterTabs = [
    { id: 'all', label: t('dash.inventory.allProducts'), count: inventory.length },
    { id: 'in', label: t('dash.inventory.inStock'), count: inStockCount },
    { id: 'alerts', label: t('dash.inventory.alerts'), count: alertsCount },
  ];

  const totalItems = inventory.length || 1;

  if (itemDetail) {
    const item = inventory.find((product) => product.id === itemDetail.id) || itemDetail;
    return (
      <section className="inventory-page">
        <EntityDetails
          title={item.name}
          subtitle={`${t('dash.inventory.reference')} ${item.sku} · ${typeLibelle(item.type)}`}
          fields={[
            { label: t('dash.inventory.category'), value: typeLibelle(item.type) },
            { label: 'SKU', value: item.sku },
            { label: t('dash.inventory.supplier'), value: item.supplier },
            { label: t('dash.inventory.quantity'), value: `${item.quantity} ${unitLibelle(item.unit)}` },
            { label: t('dash.inventory.alertThreshold'), value: item.minimum },
            { label: t('dash.inventory.unitPrice'), value: formaterMontant(item.unitPrice) },
            { label: t('dash.inventory.totalValue'), value: formaterMontant(item.quantity * item.unitPrice) },
            { label: t('common.status'), value: { in: t('dash.inventory.inStock'), low: t('dash.inventory.lowStock'), out: t('dash.inventory.outOfStock') }[obtenirStatutStock(item)] },
          ]}
          onBack={() => definirDetailProduit(null)}
          onEdit={() => { definirDetailProduit(null); ouvrirModificationProduit(item); }}
          onDelete={() => { definirDetailProduit(null); definirProduitASupprimer(item); }}
        />
        {itemToDelete && (
          <ConfirmDeleteModal itemName={itemToDelete.name} itemType={t('dash.inventory.deleteItemType')}
            annuler={() => definirProduitASupprimer(null)} confirmer={confirmerSuppression} />
        )}
      </section>
    );
  }
  return (
    <section className="inventory-page">
      <header className="inventory-heading">
        <div>
          <p className="dashboard-eyebrow">{t('dash.inventory.eyebrow')}</p>
          <h1>{t('dash.nav.inventory')}</h1>
          <p>{t('dash.inventory.subtitle')}</p>
        </div>
        <button className="dashboard-primary-button" onClick={ouvrirAjoutProduit}>
          <i className="bi bi-plus-lg" aria-hidden="true"></i>
          {t('dash.inventory.newProduct')}
        </button>
      </header>

      {successMessage && (
        <div className="delete-success-banner" role="status">
          <span>
            <i className="bi bi-check-circle-fill" aria-hidden="true"></i>
            {successMessage}
          </span>
          <button type="button" className="delete-success-close" aria-label={t('dash.inventory.closeMessage')} onClick={() => definirMessageSucces('')}>
            <i className="bi bi-x-lg" aria-hidden="true"></i>
          </button>
        </div>
      )}

      <section className="inventory-summary" aria-label={t('dash.inventory.summaryAria')}>
        <article className="inventory-summary-card">
          <span className="inventory-summary-icon asset-icon"><i className="bi bi-currency-exchange" aria-hidden="true"></i></span>
          <div><span>{t('dash.inventory.stockValue')}</span><strong>{formaterMontant(totalAssetValue)}</strong></div>
        </article>
        <article className="inventory-summary-card">
          <span className="inventory-summary-icon product-icon"><i className="bi bi-box-seam" aria-hidden="true"></i></span>
          <div><span>{t('dash.inventory.listedProducts')}</span><strong>{inventory.length} <small>{t('dash.inventory.productsCount')}</small></strong></div>
        </article>
        <article className="inventory-alert-card">
          <span className="inventory-summary-icon alert-icon"><i className="bi bi-exclamation-triangle" aria-hidden="true"></i></span>
          <div>
            <strong>{alertsCount} {t('common.stockAlerts')}</strong>
            <span>{lowStockCount} {t('dash.inventory.lowShort')} · {outStockCount} {t('dash.inventory.outShort')}</span>
          </div>
        </article>
      </section>

      <div className="inventory-stock-overview" aria-label={t('dash.inventory.distributionAria')}>
        <div className="inventory-stock-bar">
          <span className="stock-bar-in" style={{ width: `${inventory.length ? (inStockCount / totalItems) * 100 : 0}%` }}></span>
          <span className="stock-bar-low" style={{ width: `${inventory.length ? (lowStockCount / totalItems) * 100 : 0}%` }}></span>
          <span className="stock-bar-out" style={{ width: `${inventory.length ? (outStockCount / totalItems) * 100 : 0}%` }}></span>
        </div>
        <div className="inventory-stock-legend">
          <span><i className="status-dot dot-in"></i>{t('dash.inventory.inStock')} : {inStockCount}</span>
          <span><i className="status-dot dot-low"></i>{t('dash.inventory.lowStock')} : {lowStockCount}</span>
          <span><i className="status-dot dot-out"></i>{t('dash.inventory.outOfStock')} : {outStockCount}</span>
        </div>
      </div>

      {alertsCount > 0 && (
        <div className="inventory-alert-banner" role="status">
          <i className="bi bi-exclamation-circle" aria-hidden="true"></i>
          <span><strong>{t('dash.inventory.checkLevels')}</strong> {alertsCount} {t('dash.inventory.restockNeeded')}</span>
          <button onClick={() => { definirFiltreActif('alerts'); definirPageActuelle(1); }}>
            {t('dash.inventory.viewAlerts')} <i className="bi bi-arrow-right" aria-hidden="true"></i>
          </button>
        </div>
      )}

      <section className="inventory-panel">
        <div className="inventory-tabs" role="tablist" aria-label={t('dash.inventory.filterAria')}>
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
              placeholder={t('dash.inventory.searchPlaceholder')}
              aria-label={t('dash.inventory.searchAria')}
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
              aria-label={t('dash.inventory.filterCategoryAria')}
            >
              <option value="all">{t('dash.inventory.allCategories')}</option>
              <option value="Médicaments">{t('dash.inventory.medications')}</option>
              <option value="Matériel dentaire">{t('dash.inventory.dentalSupplies')}</option>
            </select>
          </label>
          <label className="inventory-type-filter">
            <i className="bi bi-sort-down" aria-hidden="true"></i>
            <select value={sortKey} onChange={(e) => definirTri(e.target.value)} aria-label={t('dash.inventory.sortAria')}>
              <option value="name">{t('common.name')}</option>
              <option value="type">{t('dash.inventory.category')}</option>
              <option value="quantity">{t('dash.inventory.quantity')}</option>
              <option value="unitPrice">{t('dash.inventory.unitPrice')}</option>
            </select>
          </label>
          <button type="button" className="calendar-today" onClick={exporterStockCSV}>
            <i className="bi bi-download" aria-hidden="true"></i> {t('dash.inventory.exportCsv')}
          </button>
        </div>

        <div className="inventory-table-wrap">
          <table className="inventory-table">
            <thead>
              <tr>
                <th>{t('dash.inventory.product')}</th>
                <th>{t('dash.inventory.category')}</th>
                <th>SKU</th>
                <th>{t('dash.inventory.supplier')}</th>
                <th>{t('dash.inventory.quantity')}</th>
                <th>{t('common.status')}</th>
                <th>{t('dash.inventory.value')}</th>
                <th>{t('common.actions')}</th>
              </tr>
            </thead>
            <tbody>
              {visibleInventory.map((item) => {
                const status = obtenirStatutStock(item);
                const statusLabels = { in: t('dash.inventory.inStock'), low: t('dash.inventory.lowStock'), out: t('dash.inventory.outOfStock') };

                return (
                  <tr key={item.id}>
                    <td>
                      <span className={`inventory-product-icon ${item.type === 'Médicaments' ? 'medicine-product' : 'supply-product'}`}>
                        <i className={`bi ${item.type === 'Médicaments' ? 'bi-capsule' : 'bi-box2'}`} aria-hidden="true"></i>
                      </span>
                      <strong>{item.name}</strong>
                    </td>
                    <td>{typeLibelle(item.type)}</td>
                    <td className="inventory-sku">{item.sku}</td>
                    <td><i className="bi bi-building inventory-vendor-icon" aria-hidden="true"></i>{item.supplier}</td>
                    <td>
                      <div className="inventory-quantity-control">
                        <button onClick={() => modifierQuantiteStock(item.id, -1)} disabled={item.quantity === 0} aria-label={`${t('dash.inventory.removeUnitPrefix')} ${item.name}`}>
                          <i className="bi bi-dash" aria-hidden="true"></i>
                        </button>
                        <strong>{item.quantity}</strong><span>{unitLibelle(item.unit)}</span>
                        <button onClick={() => modifierQuantiteStock(item.id, 1)} aria-label={`${t('dash.inventory.addUnitPrefix')} ${item.name}`}>
                          <i className="bi bi-plus" aria-hidden="true"></i>
                        </button>
                      </div>
                    </td>
                    <td><span className={`inventory-status status-${status}`}><i></i>{statusLabels[status]}</span></td>
                    <td className="inventory-value">{formaterMontant(item.quantity * item.unitPrice)}</td>
                    <td>
                      <button type="button" className="text-button" onClick={() => definirDetailProduit(item)}>{t('dash.inventory.details')}</button>
                      <button type="button" className="btn-edit-row" onClick={() => ouvrirModificationProduit(item)}>
                        <i className="bi bi-pencil" aria-hidden="true"></i>{t('common.edit')}
                      </button>
                      <button type="button" className="btn-delete-row" onClick={() => definirProduitASupprimer(item)}>
                        <i className="bi bi-trash" aria-hidden="true"></i>{t('common.delete')}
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
                          ? t('dash.inventory.emptyFiltered')
                          : t('dash.inventory.emptyStock')}
                      </span>
                      {!inventory.length && (
                        <button className="text-button" onClick={() => definirFormulaireOuvert(true)}>
                          {t('dash.inventory.addProduct')} <i className="bi bi-arrow-right" aria-hidden="true"></i>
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
              <div><p className="dashboard-eyebrow">{t('dash.inventory.modalEyebrow')}</p><h2 id="inventory-form-title">{itemToEdit ? t('dash.inventory.editProduct') : t('dash.inventory.addProduct')}</h2></div>
              <button type="button" className="modal-close" aria-label={t('common.close')} onClick={() => { definirFormulaireOuvert(false); definirProduitAModifier(null); }}><i className="bi bi-x-lg" aria-hidden="true"></i></button>
            </div>
            <p className="appointment-form-date">{t('dash.inventory.formIntro')}</p>
            <form noValidate onSubmit={enregistrerProduit}>
              <label>{t('dash.inventory.productName')}<input value={name} onChange={(e) => definirNom(e.target.value)} required autoFocus placeholder={t('dash.inventory.productPlaceholder')} /></label>
              <label>
                {t('dash.inventory.category')}
                <select value={type} onChange={(e) => setType(e.target.value)}>
                  <option value="Médicaments">{t('dash.inventory.medications')}</option>
                  <option value="Matériel dentaire">{t('dash.inventory.dentalSupplies')}</option>
                </select>
              </label>
              <div className="appointment-form-row">
                <label>{t('dash.inventory.initialQuantity')}<input type="number" min="0" step="1" value={quantity} onChange={(e) => setQuantity(e.target.value)} required /></label>
                <label>{t('dash.inventory.alertThreshold')}<input type="number" min="0" step="1" value={minimum} onChange={(e) => setMinimum(e.target.value)} required /></label>
              </div>
              <div className="appointment-form-row">
                <label>
                  {t('dash.inventory.unit')}
                  <select value={unit} onChange={(e) => setUnit(e.target.value)}>
                    <option value="unités">{t('dash.inventory.units')}</option>
                    <option value="boîtes">{t('dash.inventory.boxes')}</option>
                    <option value="flacons">{t('dash.inventory.bottles')}</option>
                    <option value="tubes">{t('dash.inventory.tubes')}</option>
                  </select>
                </label>
                <label>{t('dash.inventory.unitPrice')} (DH)<input type="number" min="0" step="0.01" value={unitPrice} onChange={(e) => setUnitPrice(e.target.value)} required /></label>
              </div>
              <label>{t('dash.inventory.supplier')}<input value={supplier} onChange={(e) => setSupplier(e.target.value)} required placeholder={t('dash.inventory.supplierPlaceholder')} /></label>
              {formError && <p className="billing-form-error" role="alert">{formError}</p>}
              <div className="appointment-form-actions">
                <button type="button" className="calendar-today" onClick={() => { definirFormulaireOuvert(false); definirProduitAModifier(null); }}>{t('common.cancel')}</button>
                <button type="submit" className="dashboard-primary-button"><i className="bi bi-plus-lg" aria-hidden="true"></i>{itemToEdit ? t('dash.inventory.saveChanges') : t('dash.inventory.addToStock')}</button>
              </div>
            </form>
          </section>
        </div>
      )}

      {itemToDelete && (
        <ConfirmDeleteModal
          itemName={itemToDelete.name}
          itemType={t('dash.inventory.deleteItemType')}
          annuler={() => definirProduitASupprimer(null)}
          confirmer={confirmerSuppression}
        />
      )}
    </section>
  );
}

export default InventorySection;
