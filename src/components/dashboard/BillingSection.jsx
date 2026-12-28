import { useState } from 'react';
import { formaterMontant } from './dashboardHelpers';
import { comparerValeurs, exporterCSV } from './dashboardHelpers';
import PaginationBar from './PaginationBar';
import ConfirmDeleteModal from './ConfirmDeleteModal';
import EntityDetails from './EntityDetails';
import { useLangue } from '../../i18n/i18n.jsx';

// Section Facturation et paiements (code simple avec useState)
function BillingSection({ invoices, mettreAJourFactures, patients }) {
  const { langue, t } = useLangue();
  const dateLocale = langue === 'ar' ? 'ar-MA' : langue === 'en' ? 'en-GB' : 'fr-FR';
  const statutLibelle = (statut) => statut === 'Payée'
    ? t('dash.billing.paid')
    : statut === 'Partiellement payée' ? t('dash.billing.partiallyPaid') : t('dash.billing.pending');
  // États des modales
  const [formOpen, definirFormulaireOuvert] = useState(false);
  const [paymentInvoiceId, definirFacturePaiement] = useState(null);
  const [invoiceToDelete, setInvoiceToDelete] = useState(null);
  const [invoiceToEdit, setInvoiceToEdit] = useState(null);
  const [invoiceDetail, definirDetailFacture] = useState(null);

  // États simples pour les champs des formulaires
  const [selectedPatient, definirPatientSelectionne] = useState('');
  const [amountInput, definirMontantSaisi] = useState('');
  const [paidInput, definirMontantPaye] = useState('0');
  const [paymentInput, definirPaiementSaisi] = useState('');
  const [formError, definirErreurFormulaire] = useState('');
  const [successMessage, definirMessageSucces] = useState('');

  // États pour la pagination (10, 25 ou 50 éléments par page)
  const [currentPage, definirPageActuelle] = useState(1);
  const [itemsPerPage, definirElementsParPage] = useState(10);
  const [search, definirRecherche] = useState('');
  const [statusFilter, definirFiltreStatut] = useState('all');
  const [patientFilter, definirFiltrePatient] = useState('all');
  const [sortKey, definirTri] = useState('patient');

  // Calcul des totaux avec reduce
  const { collectedAmount, remainingAmount } = invoices.reduce((totals, invoice) => {
    totals.collectedAmount += invoice.paidAmount;
    totals.remainingAmount += invoice.amount - invoice.paidAmount;
    return totals;
  }, { collectedAmount: 0, remainingAmount: 0 });

  const facturesFiltrees = invoices.filter((invoice) => {
    const status = invoice.amount === invoice.paidAmount
      ? 'Payée'
      : invoice.paidAmount > 0 ? 'Partiellement payée' : 'En attente';
    const matchesSearch = invoice.patient.toLowerCase().includes(search.trim().toLowerCase());
    return matchesSearch
      && (statusFilter === 'all' || status === statusFilter)
      && (patientFilter === 'all' || invoice.patient === patientFilter);
  }).sort((a, b) => {
    return comparerValeurs(a[sortKey], b[sortKey]);
  });
  const startIndex = (currentPage - 1) * itemsPerPage;
  const visibleInvoices = facturesFiltrees.slice(startIndex, startIndex + itemsPerPage);
  const paymentInvoice = invoices.find((inv) => inv.id === paymentInvoiceId);

  const exporterFacturesCSV = () => exporterCSV(
    'factures.csv',
    [t('dash.billing.reference'), t('dash.billing.patient'), t('dash.billing.amount'), t('dash.billing.paid'), t('dash.billing.remaining'), t('common.status'), t('dash.billing.payments')],
    facturesFiltrees.map((invoice) => [
      invoice.reference,
      invoice.patient,
      invoice.amount,
      invoice.paidAmount,
      invoice.amount - invoice.paidAmount,
      statutLibelle(invoice.paidAmount === invoice.amount ? 'Payée' : invoice.paidAmount > 0 ? 'Partiellement payée' : 'En attente'),
      (invoice.payments || []).map((payment) => `${payment.date}: ${payment.amount}`).join(' ; '),
    ])
  );

  // 1. Ouvrir la modal de création
  const ouvrirCreationFacture = () => {
    definirPatientSelectionne('');
    definirMontantSaisi('');
    definirMontantPaye('0');
    definirErreurFormulaire('');
    definirFormulaireOuvert(true);
  };

  // 2. Ajouter une nouvelle facture
  const ajouterFacture = (e) => {
    e.preventDefault();
    const amount = Number(amountInput);
    const paidAmount = Number(paidInput || 0);

    if (!selectedPatient || amount <= 0 || paidAmount < 0 || paidAmount > amount) {
      definirErreurFormulaire(t('dash.billing.formError'));
      return;
    }

    const id = Date.now();
    const year = new Date().getFullYear();
    const sequence = invoices.length + 1;
    const reference = `FAC-${year}-${String(sequence).padStart(3, '0')}`;

    const newInvoice = {
      id,
      reference,
      patient: selectedPatient,
      amount,
      paidAmount,
      payments: paidAmount > 0 ? [{ id, amount: paidAmount, date: new Date().toISOString() }] : [],
    };

    mettreAJourFactures([newInvoice, ...invoices]);
    definirFormulaireOuvert(false);
    definirPageActuelle(1);
    definirMessageSucces(`${t('dash.billing.createdPrefix')} « ${reference} »${t('dash.billing.createdSuffix')}`);
  };

  // 3. Ouvrir la modal de paiement
  const ouvrirPaiementFacture = (invoice) => {
    definirPaiementSaisi('');
    definirErreurFormulaire('');
    definirFacturePaiement(invoice.id);
  };

  // 4. Enregistrer un paiement sur une facture
  const enregistrerPaiement = (e) => {
    e.preventDefault();
    if (!paymentInvoice) return;

    const payment = Number(paymentInput);
    const due = paymentInvoice.amount - paymentInvoice.paidAmount;

    if (payment <= 0 || payment > due) {
      definirErreurFormulaire(t('dash.billing.paymentError'));
      return;
    }

    const newPaymentRecord = {
      id: Date.now(),
      amount: payment,
      date: new Date().toISOString(),
    };

    const updatedInvoices = invoices.map((inv) => {
      if (inv.id === paymentInvoice.id) {
        return {
          ...inv,
          paidAmount: Math.min(inv.amount, inv.paidAmount + payment),
          payments: [...(inv.payments || []), newPaymentRecord],
        };
      }
      return inv;
    });

    mettreAJourFactures(updatedInvoices);
    definirFacturePaiement(null);
    definirMessageSucces(`${t('dash.billing.paymentRecordedPrefix')} ${formaterMontant(payment)} ${t('dash.billing.paymentRecordedMiddle')} « ${paymentInvoice.reference} »${t('dash.billing.paymentRecordedSuffix')}`);
  };

  // 5. Ouvrir la modal de modification
  const ouvrirModificationFacture = (invoice) => {
    definirPatientSelectionne(invoice.patient);
    definirMontantSaisi(String(invoice.amount));
    definirErreurFormulaire('');
    setInvoiceToEdit(invoice);
  };

  // 6. Enregistrer la modification d'une facture
  const enregistrerModificationFacture = (e) => {
    e.preventDefault();
    if (!invoiceToEdit) return;

    const amount = Number(amountInput);
    if (!selectedPatient || amount <= 0 || amount < invoiceToEdit.paidAmount) {
      definirErreurFormulaire(t('dash.billing.editError'));
      return;
    }

    const updatedInvoices = invoices.map((inv) => (
      inv.id === invoiceToEdit.id ? { ...inv, patient: selectedPatient, amount } : inv
    ));

    mettreAJourFactures(updatedInvoices);
    definirMessageSucces(`${t('dash.billing.updatedPrefix')} « ${invoiceToEdit.reference} »${t('dash.billing.updatedSuffix')}`);
    setInvoiceToEdit(null);
  };

  // 7. Supprimer une facture après confirmation
  const confirmerSuppression = () => {
    if (!invoiceToDelete) return;

    const updatedInvoices = invoices.filter((inv) => inv.id !== invoiceToDelete.id);
    mettreAJourFactures(updatedInvoices);

    const maxPage = Math.max(1, Math.ceil(updatedInvoices.length / itemsPerPage));
    if (currentPage > maxPage) {
      definirPageActuelle(maxPage);
    }

    definirMessageSucces(`${t('dash.billing.deletedPrefix')} « ${invoiceToDelete.reference} »${t('dash.billing.deletedSuffix')}`);
    setInvoiceToDelete(null);
  };

  if (invoiceDetail) {
    const invoice = invoices.find((entry) => entry.id === invoiceDetail.id) || invoiceDetail;
    const paiements = invoice.payments || [];
    return (
      <section className="billing-page">
        <EntityDetails
          title={`${t('dash.billing.invoice')} ${invoice.reference}`}
          subtitle={`${t('dash.billing.patient')} : ${invoice.patient}`}
          fields={[
            { label: t('dash.billing.totalAmount'), value: formaterMontant(invoice.amount) },
            { label: t('dash.billing.paidAmount'), value: formaterMontant(invoice.paidAmount) },
            { label: t('dash.billing.remainingAmount'), value: formaterMontant(invoice.amount - invoice.paidAmount) },
            { label: t('common.status'), value: statutLibelle(invoice.paidAmount === invoice.amount ? 'Payée' : invoice.paidAmount > 0 ? 'Partiellement payée' : 'En attente') },
            { label: t('dash.billing.paymentHistory'), value: paiements.length ? paiements.map((payment) => `${new Date(payment.date).toLocaleDateString(dateLocale)} · ${formaterMontant(payment.amount)}`).join(' ; ') : t('dash.billing.noPayments') },
          ]}
          onBack={() => definirDetailFacture(null)}
          onEdit={() => { definirDetailFacture(null); ouvrirModificationFacture(invoice); }}
          onDelete={() => { definirDetailFacture(null); setInvoiceToDelete(invoice); }}
        />
        {invoiceToDelete && (
          <ConfirmDeleteModal itemName={invoiceToDelete.reference} itemType={t('dash.billing.deleteItemType')}
            annuler={() => setInvoiceToDelete(null)} confirmer={confirmerSuppression} />
        )}
      </section>
    );
  }

  return (
    <section className="billing-page">
      <header className="inventory-heading">
        <div>
          <p className="dashboard-eyebrow">{t('dash.billing.eyebrow')}</p>
          <h1>{t('dash.billing.title')}</h1>
          <p>{t('dash.billing.subtitle')}</p>
        </div>
        <button className="dashboard-primary-button" onClick={ouvrirCreationFacture} disabled={patients.length === 0}>
          <i className="bi bi-file-earmark-plus" aria-hidden="true"></i>
          {t('dash.billing.createInvoice')}
        </button>
      </header>

      {patients.length === 0 && (
        <p className="billing-patient-notice">
          {t('dash.billing.noPatientNoticeStart')} « {t('dash.nav.patients')} » {t('dash.billing.noPatientNoticeEnd')}
        </p>
      )}

      {/* Message de confirmation après suppression ou action */}
      {successMessage && (
        <div className="delete-success-banner" role="status">
          <span>
            <i className="bi bi-check-circle-fill" aria-hidden="true"></i>
            {successMessage}
          </span>
          <button type="button" className="delete-success-close" aria-label={t('dash.billing.closeMessage')} onClick={() => definirMessageSucces('')}>
            <i className="bi bi-x-lg" aria-hidden="true"></i>
          </button>
        </div>
      )}

      <section className="inventory-summary billing-summary" aria-label={t('dash.billing.summaryAria')}>
        <article className="inventory-summary-card">
          <span className="inventory-summary-icon asset-icon"><i className="bi bi-receipt" aria-hidden="true"></i></span>
          <div><span>{t('dash.billing.recordedInvoices')}</span><strong>{invoices.length}</strong></div>
        </article>
        <article className="inventory-summary-card">
          <span className="inventory-summary-icon product-icon"><i className="bi bi-cash-coin" aria-hidden="true"></i></span>
          <div><span>{t('dash.billing.collectedAmount')}</span><strong>{formaterMontant(collectedAmount)}</strong></div>
        </article>
        <article className="inventory-summary-card">
          <span className="inventory-summary-icon alert-icon"><i className="bi bi-hourglass-split" aria-hidden="true"></i></span>
          <div><span>{t('dash.billing.remainingAmount')}</span><strong>{formaterMontant(remainingAmount)}</strong></div>
        </article>
      </section>

      <section className="inventory-panel">
        <div className="entity-list-filters">
          <label>{t('common.search')}
            <input value={search} onChange={(e) => { definirRecherche(e.target.value); definirPageActuelle(1); }} placeholder={t('dash.billing.searchPlaceholder')} />
          </label>
          <label>{t('common.status')}
            <select value={statusFilter} onChange={(e) => { definirFiltreStatut(e.target.value); definirPageActuelle(1); }}>
              <option value="all">{t('dash.billing.allStatuses')}</option>
              <option value="En attente">{t('dash.billing.pending')}</option>
              <option value="Partiellement payée">{t('dash.billing.partiallyPaid')}</option>
              <option value="Payée">{t('dash.billing.paid')}</option>
            </select>
          </label>
          <label>{t('dash.billing.patient')}
            <select value={patientFilter} onChange={(e) => { definirFiltrePatient(e.target.value); definirPageActuelle(1); }}>
              <option value="all">{t('dash.billing.allPatients')}</option>
              {[...new Set(invoices.map((invoice) => invoice.patient))].sort((a, b) => a.localeCompare(b, 'fr')).map((name) => <option key={name}>{name}</option>)}
            </select>
          </label>
          <label>{t('dash.billing.sortBy')}
            <select value={sortKey} onChange={(e) => definirTri(e.target.value)}>
              <option value="patient">{t('dash.billing.patient')}</option>
              <option value="amount">{t('dash.billing.amount')}</option>
              <option value="paidAmount">{t('dash.billing.paidAmount')}</option>
            </select>
          </label>
          <button type="button" className="calendar-today" onClick={exporterFacturesCSV}>
            <i className="bi bi-download" aria-hidden="true"></i> {t('dash.billing.exportCsv')}
          </button>
        </div>
        <div className="dashboard-table-wrap">
          <table className="dashboard-table billing-table">
            <thead>
              <tr>
                <th>{t('dash.billing.reference')}</th>
                <th>{t('dash.billing.patient')}</th>
                <th>{t('dash.billing.amount')}</th>
                <th>{t('dash.billing.paid')}</th>
                <th>{t('dash.billing.remaining')}</th>
                <th>{t('common.status')}</th>
                <th>{t('common.actions')}</th>
              </tr>
            </thead>
            <tbody>
              {visibleInvoices.map((invoice) => {
                const due = invoice.amount - invoice.paidAmount;
                let status = 'En attente';
                let statusClass = 'badge-warning';

                if (due === 0) {
                  status = 'Payée';
                  statusClass = 'badge-success';
                } else if (invoice.paidAmount > 0) {
                  status = 'Partiellement payée';
                  statusClass = 'badge-info';
                }

                return (
                  <tr key={invoice.id}>
                    <td>{invoice.reference}</td>
                    <td>{invoice.patient}</td>
                    <td>{formaterMontant(invoice.amount)}</td>
                    <td>{formaterMontant(invoice.paidAmount)}</td>
                    <td>{formaterMontant(due)}</td>
                    <td><span className={`table-badge ${statusClass}`}>{statutLibelle(status)}</span></td>
                    <td className="billing-table-actions">
                      <button type="button" className="text-button" onClick={() => definirDetailFacture(invoice)}>{t('dash.billing.details')}</button>
                      <button type="button" className="btn-edit-row" onClick={() => ouvrirModificationFacture(invoice)}>
                        <i className="bi bi-pencil" aria-hidden="true"></i>{t('common.edit')}
                      </button>
                      {due > 0 && (
                        <button className="billing-payment-button" onClick={() => ouvrirPaiementFacture(invoice)}>
                          {t('dash.billing.recordPayment')}
                        </button>
                      )}
                      <button type="button" className="btn-delete-row" onClick={() => setInvoiceToDelete(invoice)}>
                        <i className="bi bi-trash" aria-hidden="true"></i>{t('common.delete')}
                      </button>
                    </td>
                  </tr>
                );
              })}

              {facturesFiltrees.length === 0 && (
                <tr>
                  <td className="inventory-empty" colSpan="7">
                    {invoices.length === 0
                      ? <>{t('dash.billing.emptyStart')} « {t('dash.billing.createInvoice')} » {t('dash.billing.emptyEnd')}</>
                      : t('dash.billing.emptyFiltered')}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <PaginationBar
          page={currentPage}
          totalItems={facturesFiltrees.length}
          itemsPerPage={itemsPerPage}
          changerPage={definirPageActuelle}
          changerNombreParPage={(value) => {
            definirElementsParPage(value);
            definirPageActuelle(1);
          }}
        />
      </section>

      {/* Modal : Créer une facture */}
      {formOpen && (
        <div className="appointment-modal-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) definirFormulaireOuvert(false); }}>
          <section className="appointment-modal" role="dialog" aria-modal="true" aria-labelledby="invoice-form-title">
            <div className="appointment-modal-heading">
              <div><p className="dashboard-eyebrow">{t('dash.billing.eyebrow')}</p><h2 id="invoice-form-title">{t('dash.billing.createInvoice')}</h2></div>
              <button type="button" className="modal-close" aria-label={t('common.close')} onClick={() => definirFormulaireOuvert(false)}><i className="bi bi-x-lg" aria-hidden="true"></i></button>
            </div>
            <p className="appointment-form-date">{t('dash.billing.formIntro')}</p>
            <form onSubmit={ajouterFacture}>
              <label>
                {t('dash.billing.patient')}
                <select value={selectedPatient} onChange={(e) => definirPatientSelectionne(e.target.value)} required autoFocus>
                  <option value="" disabled>{t('dash.billing.choosePatient')}</option>
                  {patients.map((p) => (
                    <option key={p.id} value={p.name}>
                      {p.name}{p.phone ? ` · ${p.phone}` : ''}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                {t('dash.billing.totalAmount')} (DH)
                <input type="number" min="1" step="0.01" value={amountInput} onChange={(e) => definirMontantSaisi(e.target.value)} required />
              </label>
              <label>
                {t('dash.billing.alreadyPaidAmount')} (DH)
                <input type="number" min="0" step="0.01" value={paidInput} onChange={(e) => definirMontantPaye(e.target.value)} required />
              </label>
              {formError && <p className="billing-form-error" role="alert">{formError}</p>}
              <div className="appointment-form-actions">
                <button type="button" className="calendar-today" onClick={() => definirFormulaireOuvert(false)}>{t('common.cancel')}</button>
                <button type="submit" className="dashboard-primary-button">{t('dash.billing.saveInvoice')}</button>
              </div>
            </form>
          </section>
        </div>
      )}

      {/* Modal : Enregistrer un paiement */}
      {paymentInvoice && (
        <div className="appointment-modal-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) definirFacturePaiement(null); }}>
          <section className="appointment-modal" role="dialog" aria-modal="true" aria-labelledby="payment-form-title">
            <div className="appointment-modal-heading">
              <div><p className="dashboard-eyebrow">{t('dash.billing.invoiceEyebrow')} {paymentInvoice.reference}</p><h2 id="payment-form-title">{t('dash.billing.recordPayment')}</h2></div>
              <button type="button" className="modal-close" aria-label={t('common.close')} onClick={() => definirFacturePaiement(null)}><i className="bi bi-x-lg" aria-hidden="true"></i></button>
            </div>
            <p className="appointment-form-date">{t('dash.billing.remainingAmount')} : {formaterMontant(paymentInvoice.amount - paymentInvoice.paidAmount)}</p>
            <form onSubmit={enregistrerPaiement}>
              <label>
                {t('dash.billing.paymentAmount')} (DH)
                <input
                  type="number"
                  min="1"
                  max={paymentInvoice.amount - paymentInvoice.paidAmount}
                  step="0.01"
                  value={paymentInput}
                  onChange={(e) => definirPaiementSaisi(e.target.value)}
                  required
                  autoFocus
                />
              </label>
              {formError && <p className="billing-form-error" role="alert">{formError}</p>}
              <div className="appointment-form-actions">
                <button type="button" className="calendar-today" onClick={() => definirFacturePaiement(null)}>{t('common.cancel')}</button>
                <button type="submit" className="dashboard-primary-button">{t('dash.billing.savePayment')}</button>
              </div>
            </form>
          </section>
        </div>
      )}

      {/* Modal : Modifier une facture */}
      {invoiceToEdit && (
        <div className="appointment-modal-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) setInvoiceToEdit(null); }}>
          <section className="appointment-modal" role="dialog" aria-modal="true" aria-labelledby="edit-invoice-title">
            <div className="appointment-modal-heading">
              <div><p className="dashboard-eyebrow">{t('dash.billing.eyebrow')} · {invoiceToEdit.reference}</p><h2 id="edit-invoice-title">{t('dash.billing.editInvoice')}</h2></div>
              <button type="button" className="modal-close" aria-label={t('common.close')} onClick={() => setInvoiceToEdit(null)}><i className="bi bi-x-lg" aria-hidden="true"></i></button>
            </div>
            <p className="appointment-form-date">{t('dash.billing.editIntro')}</p>
            <form onSubmit={enregistrerModificationFacture}>
              <label>
                {t('dash.billing.patient')}
                <select value={selectedPatient} onChange={(e) => definirPatientSelectionne(e.target.value)} required>
                  {!patients.some((p) => p.name === invoiceToEdit.patient) && (
                    <option value={invoiceToEdit.patient}>{invoiceToEdit.patient}</option>
                  )}
                  {patients.map((p) => (
                    <option key={p.id} value={p.name}>
                      {p.name}{p.phone ? ` · ${p.phone}` : ''}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                {t('dash.billing.totalAmount')} (DH)
                <input
                  type="number"
                  min={Math.max(1, invoiceToEdit.paidAmount)}
                  step="0.01"
                  value={amountInput}
                  onChange={(e) => definirMontantSaisi(e.target.value)}
                  required
                />
              </label>
              {formError && <p className="billing-form-error" role="alert">{formError}</p>}
              <div className="appointment-form-actions">
                <button type="button" className="calendar-today" onClick={() => setInvoiceToEdit(null)}>{t('common.cancel')}</button>
                <button type="submit" className="dashboard-primary-button">{t('dash.billing.saveChanges')}</button>
              </div>
            </form>
          </section>
        </div>
      )}

      {invoiceToDelete && (
        <ConfirmDeleteModal
          itemName={invoiceToDelete.reference}
          itemType={t('dash.billing.deleteItemType')}
          annuler={() => setInvoiceToDelete(null)}
          confirmer={confirmerSuppression}
        />
      )}
    </section>
  );
}

export default BillingSection;
