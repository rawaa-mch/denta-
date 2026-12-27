import { useState } from 'react';
import { formaterMontant } from './dashboardHelpers';
import { comparerValeurs, exporterCSV } from './dashboardHelpers';
import PaginationBar from './PaginationBar';
import ConfirmDeleteModal from './ConfirmDeleteModal';
import EntityDetails from './EntityDetails';

// Section Facturation et paiements (code simple avec useState)
function BillingSection({ invoices, mettreAJourFactures, patients }) {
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
    ['Référence', 'Patient', 'Montant', 'Payé', 'Reste', 'Statut', 'Paiements'],
    facturesFiltrees.map((invoice) => [
      invoice.reference,
      invoice.patient,
      invoice.amount,
      invoice.paidAmount,
      invoice.amount - invoice.paidAmount,
      invoice.paidAmount === invoice.amount ? 'Payée' : invoice.paidAmount > 0 ? 'Partiellement payée' : 'En attente',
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
      definirErreurFormulaire('Vérifiez le patient et les montants saisis.');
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
    definirMessageSucces(`La facture « ${reference} » a bien été créée.`);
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
      definirErreurFormulaire('Le paiement doit être supérieur à 0 et ne pas dépasser le reste.');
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
    definirMessageSucces(`Paiement de ${formaterMontant(payment)} enregistré pour « ${paymentInvoice.reference} ».`);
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
      definirErreurFormulaire('Le montant doit couvrir les paiements déjà enregistrés.');
      return;
    }

    const updatedInvoices = invoices.map((inv) => (
      inv.id === invoiceToEdit.id ? { ...inv, patient: selectedPatient, amount } : inv
    ));

    mettreAJourFactures(updatedInvoices);
    definirMessageSucces(`La facture « ${invoiceToEdit.reference} » a bien été modifiée.`);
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

    definirMessageSucces(`La facture « ${invoiceToDelete.reference} » a bien été supprimée.`);
    setInvoiceToDelete(null);
  };

  if (invoiceDetail) {
    const invoice = invoices.find((entry) => entry.id === invoiceDetail.id) || invoiceDetail;
    const paiements = invoice.payments || [];
    return (
      <section className="billing-page">
        <EntityDetails
          title={`Facture ${invoice.reference}`}
          subtitle={`Patient : ${invoice.patient}`}
          fields={[
            { label: 'Montant total', value: formaterMontant(invoice.amount) },
            { label: 'Montant payé', value: formaterMontant(invoice.paidAmount) },
            { label: 'Montant restant', value: formaterMontant(invoice.amount - invoice.paidAmount) },
            { label: 'Statut', value: invoice.paidAmount === invoice.amount ? 'Payée' : invoice.paidAmount > 0 ? 'Partiellement payée' : 'En attente' },
            { label: 'Historique des paiements', value: paiements.length ? paiements.map((payment) => `${new Date(payment.date).toLocaleDateString('fr-FR')} · ${formaterMontant(payment.amount)}`).join(' ; ') : 'Aucun paiement' },
          ]}
          onBack={() => definirDetailFacture(null)}
          onEdit={() => { definirDetailFacture(null); ouvrirModificationFacture(invoice); }}
          onDelete={() => { definirDetailFacture(null); setInvoiceToDelete(invoice); }}
        />
        {invoiceToDelete && (
          <ConfirmDeleteModal itemName={invoiceToDelete.reference} itemType="la facture"
            annuler={() => setInvoiceToDelete(null)} confirmer={confirmerSuppression} />
        )}
      </section>
    );
  }

  return (
    <section className="billing-page">
      <header className="inventory-heading">
        <div>
          <p className="dashboard-eyebrow">FINANCES</p>
          <h1>Facturation et paiements</h1>
          <p>Suivez les factures, les paiements reçus et les montants restants.</p>
        </div>
        <button className="dashboard-primary-button" onClick={ouvrirCreationFacture} disabled={patients.length === 0}>
          <i className="bi bi-file-earmark-plus" aria-hidden="true"></i>
          Créer une facture
        </button>
      </header>

      {patients.length === 0 && (
        <p className="billing-patient-notice">
          Ajoutez d’abord un patient dans « Patients » pour pouvoir créer une facture.
        </p>
      )}

      {/* Message de confirmation après suppression ou action */}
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

      <section className="inventory-summary billing-summary" aria-label="Résumé de la facturation">
        <article className="inventory-summary-card">
          <span className="inventory-summary-icon asset-icon"><i className="bi bi-receipt" aria-hidden="true"></i></span>
          <div><span>Factures enregistrées</span><strong>{invoices.length}</strong></div>
        </article>
        <article className="inventory-summary-card">
          <span className="inventory-summary-icon product-icon"><i className="bi bi-cash-coin" aria-hidden="true"></i></span>
          <div><span>Montant encaissé</span><strong>{formaterMontant(collectedAmount)}</strong></div>
        </article>
        <article className="inventory-summary-card">
          <span className="inventory-summary-icon alert-icon"><i className="bi bi-hourglass-split" aria-hidden="true"></i></span>
          <div><span>Montant restant</span><strong>{formaterMontant(remainingAmount)}</strong></div>
        </article>
      </section>

      <section className="inventory-panel">
        <div className="entity-list-filters">
          <label>Recherche
            <input value={search} onChange={(e) => { definirRecherche(e.target.value); definirPageActuelle(1); }} placeholder="Nom du patient" />
          </label>
          <label>Statut
            <select value={statusFilter} onChange={(e) => { definirFiltreStatut(e.target.value); definirPageActuelle(1); }}>
              <option value="all">Tous les statuts</option>
              <option>En attente</option>
              <option>Partiellement payée</option>
              <option>Payée</option>
            </select>
          </label>
          <label>Patient
            <select value={patientFilter} onChange={(e) => { definirFiltrePatient(e.target.value); definirPageActuelle(1); }}>
              <option value="all">Tous les patients</option>
              {[...new Set(invoices.map((invoice) => invoice.patient))].sort((a, b) => a.localeCompare(b, 'fr')).map((name) => <option key={name}>{name}</option>)}
            </select>
          </label>
          <label>Trier par
            <select value={sortKey} onChange={(e) => definirTri(e.target.value)}>
              <option value="patient">Patient</option>
              <option value="amount">Montant</option>
              <option value="paidAmount">Montant payé</option>
            </select>
          </label>
          <button type="button" className="calendar-today" onClick={exporterFacturesCSV}>
            <i className="bi bi-download" aria-hidden="true"></i> Exporter CSV
          </button>
        </div>
        <div className="dashboard-table-wrap">
          <table className="dashboard-table billing-table">
            <thead>
              <tr>
                <th>Référence</th>
                <th>Patient</th>
                <th>Montant</th>
                <th>Payé</th>
                <th>Reste</th>
                <th>Statut</th>
                <th>Actions</th>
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
                    <td><span className={`table-badge ${statusClass}`}>{status}</span></td>
                    <td className="billing-table-actions">
                      <button type="button" className="text-button" onClick={() => definirDetailFacture(invoice)}>Détails</button>
                      <button type="button" className="btn-edit-row" onClick={() => ouvrirModificationFacture(invoice)}>
                        <i className="bi bi-pencil" aria-hidden="true"></i>Modifier
                      </button>
                      {due > 0 && (
                        <button className="billing-payment-button" onClick={() => ouvrirPaiementFacture(invoice)}>
                          Enregistrer un paiement
                        </button>
                      )}
                      <button type="button" className="btn-delete-row" onClick={() => setInvoiceToDelete(invoice)}>
                        <i className="bi bi-trash" aria-hidden="true"></i>Supprimer
                      </button>
                    </td>
                  </tr>
                );
              })}

              {facturesFiltrees.length === 0 && (
                <tr>
                  <td className="inventory-empty" colSpan="7">
                    {invoices.length === 0 ? 'Aucune facture enregistrée. Utilisez « Créer une facture » pour commencer.' : 'Aucune facture ne correspond aux filtres.'}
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
              <div><p className="dashboard-eyebrow">FINANCES</p><h2 id="invoice-form-title">Créer une facture</h2></div>
              <button type="button" className="modal-close" aria-label="Fermer" onClick={() => definirFormulaireOuvert(false)}><i className="bi bi-x-lg" aria-hidden="true"></i></button>
            </div>
            <p className="appointment-form-date">Saisissez les informations de la facture.</p>
            <form onSubmit={ajouterFacture}>
              <label>
                Patient
                <select value={selectedPatient} onChange={(e) => definirPatientSelectionne(e.target.value)} required autoFocus>
                  <option value="" disabled>Choisir un patient</option>
                  {patients.map((p) => (
                    <option key={p.id} value={p.name}>
                      {p.name}{p.phone ? ` · ${p.phone}` : ''}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Montant total (DH)
                <input type="number" min="1" step="0.01" value={amountInput} onChange={(e) => definirMontantSaisi(e.target.value)} required />
              </label>
              <label>
                Montant déjà payé (DH)
                <input type="number" min="0" step="0.01" value={paidInput} onChange={(e) => definirMontantPaye(e.target.value)} required />
              </label>
              {formError && <p className="billing-form-error" role="alert">{formError}</p>}
              <div className="appointment-form-actions">
                <button type="button" className="calendar-today" onClick={() => definirFormulaireOuvert(false)}>Annuler</button>
                <button type="submit" className="dashboard-primary-button">Enregistrer la facture</button>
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
              <div><p className="dashboard-eyebrow">FACTURE {paymentInvoice.reference}</p><h2 id="payment-form-title">Enregistrer un paiement</h2></div>
              <button type="button" className="modal-close" aria-label="Fermer" onClick={() => definirFacturePaiement(null)}><i className="bi bi-x-lg" aria-hidden="true"></i></button>
            </div>
            <p className="appointment-form-date">Montant restant : {formaterMontant(paymentInvoice.amount - paymentInvoice.paidAmount)}</p>
            <form onSubmit={enregistrerPaiement}>
              <label>
                Montant du paiement (DH)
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
                <button type="button" className="calendar-today" onClick={() => definirFacturePaiement(null)}>Annuler</button>
                <button type="submit" className="dashboard-primary-button">Enregistrer le paiement</button>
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
              <div><p className="dashboard-eyebrow">FINANCES · {invoiceToEdit.reference}</p><h2 id="edit-invoice-title">Modifier la facture</h2></div>
              <button type="button" className="modal-close" aria-label="Fermer" onClick={() => setInvoiceToEdit(null)}><i className="bi bi-x-lg" aria-hidden="true"></i></button>
            </div>
            <p className="appointment-form-date">Les paiements déjà enregistrés restent inchangés.</p>
            <form onSubmit={enregistrerModificationFacture}>
              <label>
                Patient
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
                Montant total (DH)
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
                <button type="button" className="calendar-today" onClick={() => setInvoiceToEdit(null)}>Annuler</button>
                <button type="submit" className="dashboard-primary-button">Enregistrer les modifications</button>
              </div>
            </form>
          </section>
        </div>
      )}

      {invoiceToDelete && (
        <ConfirmDeleteModal
          itemName={invoiceToDelete.reference}
          itemType="la facture"
          annuler={() => setInvoiceToDelete(null)}
          confirmer={confirmerSuppression}
        />
      )}
    </section>
  );
}

export default BillingSection;
