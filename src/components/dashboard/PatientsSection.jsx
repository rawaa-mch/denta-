import { useState } from 'react';
import { calculerAge, afficherAge, formaterDateNaissance, obtenirInitiales, lireDateNaissance } from './dashboardHelpers';
import PaginationBar from './PaginationBar';
import ConfirmDeleteModal from './ConfirmDeleteModal';
import EntityDetails from './EntityDetails';
import { comparerValeurs, exporterCSV } from './dashboardHelpers';
import { useLangue } from '../../i18n/i18n.jsx';

// Listes simples pour choisir le jour et le mois de naissance
const daysList = [];
for (let d = 1; d <= 31; d++) {
  daysList.push(String(d).padStart(2, '0'));
}

const monthsList = [
  { value: '01', labelKey: 'dash.patients.monthJan' },
  { value: '02', labelKey: 'dash.patients.monthFeb' },
  { value: '03', labelKey: 'dash.patients.monthMar' },
  { value: '04', labelKey: 'dash.patients.monthApr' },
  { value: '05', labelKey: 'dash.patients.monthMay' },
  { value: '06', labelKey: 'dash.patients.monthJun' },
  { value: '07', labelKey: 'dash.patients.monthJul' },
  { value: '08', labelKey: 'dash.patients.monthAug' },
  { value: '09', labelKey: 'dash.patients.monthSep' },
  { value: '10', labelKey: 'dash.patients.monthOct' },
  { value: '11', labelKey: 'dash.patients.monthNov' },
  { value: '12', labelKey: 'dash.patients.monthDec' },
];

function traduireStatut(statut, t) {
  if (statut === 'Nouveau') return t('dash.patients.statusNew');
  if (statut === 'Actif') return t('dash.patients.statusActive');
  return statut;
}

function traduireValeurPatient(valeur, t) {
  if (valeur === 'Femme') return t('dash.patients.genderFemale');
  if (valeur === 'Homme') return t('dash.patients.genderMale');
  if (valeur === 'Non précisé') return t('dash.patients.genderUnspecified');
  if (valeur === 'Non renseigné') return t('dash.patients.notSpecified');
  if (valeur === 'Aucune connue') return t('dash.patients.noKnownAllergies');
  return valeur;
}

// Petite liste des patients récents affichée sur la page d'accueil du Dashboard
export function PatientList({ patients, compact = false }) {
  const { t } = useLangue();

  return (
    <div className={`patient-list ${compact ? 'patient-list-compact' : ''}`}>
      {patients.length === 0 && (
        <p className="patient-list-empty">
          {t('dash.patients.listEmpty')}
        </p>
      )}
      {patients.map((patient) => (
        <div className="patient-row" key={patient.id}>
          <span className="patient-avatar">{patient.initials}</span>
          <div className="patient-info">
            <strong>{patient.name}</strong>
            <span>{patient.detail}</span>
          </div>
          <span className={`table-badge ${patient.status === 'Nouveau' ? 'badge-info' : 'badge-success'}`}>
            {traduireStatut(patient.status, t)}
          </span>
          <button className="row-more" aria-label={`${t('dash.patients.moreOptions')} ${patient.name}`}>
            <i className="bi bi-three-dots" aria-hidden="true"></i>
          </button>
        </div>
      ))}
    </div>
  );
}

// Modal pour ajouter ou modifier un patient (avec calcul automatique de l'âge)
function PatientFormModal({ patient, fermer, enregistrer }) {
  const { t } = useLangue();
  const isEditing = Boolean(patient);
  const [currentYear] = useState(() => new Date().getFullYear());
  const initialBirth = patient
    ? lireDateNaissance(patient.birthDate, patient.birthYear)
    : { day: '', month: '', year: '' };

  // 1. États simples pour chaque champ du formulaire
  const [name, definirNom] = useState(patient ? patient.name : '');
  const [birthDay, definirJourNaissance] = useState(initialBirth.day);
  const [birthMonth, definirMoisNaissance] = useState(initialBirth.month);
  const [birthYear, definirAnneeNaissance] = useState(initialBirth.year);
  const [gender, definirGenre] = useState(patient && patient.gender ? patient.gender : 'Femme');
  const [status, definirStatut] = useState(patient && patient.status ? patient.status : 'Nouveau');
  const [phone, definirTelephone] = useState(patient ? patient.phone : '');
  const [email, definirCourriel] = useState(patient && patient.email !== '—' ? patient.email : '');
  const [bloodGroup, definirGroupeSanguin] = useState(patient && patient.bloodGroup ? patient.bloodGroup : 'Non renseigné');
  const [address, definirAdresse] = useState(patient && patient.address !== '—' ? patient.address : '');
  const [allergies, definirAllergies] = useState(
    patient && patient.allergies && patient.allergies !== 'Aucune connue' ? patient.allergies : ''
  );
  const [error, definirErreur] = useState('');

  // 2. Calcul automatique de l'âge dès que le jour, le mois ou l'année change
  const hasAnyBirthDate = Boolean(birthDay || birthMonth || birthYear);
  const hasFullBirthDate = Boolean(birthDay && birthMonth && birthYear);
  const fullBirthDate = hasFullBirthDate ? formaterDateNaissance(birthDay, birthMonth, birthYear) : '';
  const hasLegacyBirthYear = Boolean(
    patient && !patient.birthDate && patient.birthYear && !birthDay && !birthMonth && birthYear
  );
  const hasValidLegacyBirthYear = hasLegacyBirthYear && calculerAge('', birthYear) !== null;
  const hasIncompleteBirthDate = hasAnyBirthDate && !hasFullBirthDate && !hasValidLegacyBirthYear;
  const calculatedAge = hasFullBirthDate
    ? calculerAge(fullBirthDate)
    : hasValidLegacyBirthYear
      ? calculerAge('', birthYear)
      : null;

  let ageDisplay = hasIncompleteBirthDate ? t('dash.patients.dateIncomplete') : t('dash.patients.notSpecified');
  if (calculatedAge !== null) {
    ageDisplay = calculatedAge > 1
      ? `${calculatedAge} ${t('common.years')}`
      : `${calculatedAge} ${t('dash.patients.ageYear')}`;
  }

  // 3. Enregistrement du formulaire
  const soumettreFormulaire = (e) => {
    e.preventDefault();
    definirErreur('');

    const cleanName = name.trim();
    const cleanPhone = phone.trim();

    if (!cleanName) {
      definirErreur(t('dash.patients.errorNameRequired'));
      return;
    }

    if (hasIncompleteBirthDate || (hasFullBirthDate && calculatedAge === null)) {
      definirErreur(t('dash.patients.errorBirthDate'));
      return;
    }

    const emailInput = e.currentTarget.elements.namedItem('email');
    if (email.trim() && emailInput && !emailInput.checkValidity()) {
      definirErreur(t('dash.patients.errorEmailInvalid'));
      return;
    }

    const cleanAllergies = allergies.trim() || 'Aucune connue';
    const details = [];
    if (calculatedAge !== null) details.push(ageDisplay);
    if (cleanAllergies !== 'Aucune connue') {
      details.push(`${t('dash.patients.allergiesPrefix')} ${cleanAllergies}`);
    }
    if (cleanPhone) details.push(cleanPhone);

    enregistrer({
      initials: obtenirInitiales(cleanName),
      name: cleanName,
      birthDate: fullBirthDate,
      birthYear: hasFullBirthDate || hasValidLegacyBirthYear ? Number(birthYear) : null,
      gender,
      status,
      phone: cleanPhone,
      email: email.trim() || '—',
      bloodGroup,
      address: address.trim() || '—',
      allergies: cleanAllergies,
      detail: details.join(' · ') || t('dash.patients.noAdditionalInfo'),
    });
  };

  return (
    <div
      className="appointment-modal-backdrop"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) {
          fermer();
        }
      }}
    >
      <section className="appointment-modal patient-modal" role="dialog" aria-modal="true" aria-labelledby="patient-form-title">
        <div className="appointment-modal-heading">
          <div>
            <p className="dashboard-eyebrow">{t('dash.patients.manageEyebrow')}</p>
            <h2 id="patient-form-title">{isEditing ? t('dash.patients.editPatient') : t('dash.patients.addPatient')}</h2>
          </div>
          <button type="button" className="modal-close" aria-label={t('common.close')} onClick={fermer}>
            <i className="bi bi-x-lg" aria-hidden="true"></i>
          </button>
        </div>

        <p className="appointment-form-date">
          {isEditing ? t('dash.patients.editHint') : t('dash.patients.addHint')}
        </p>

        <form noValidate onSubmit={soumettreFormulaire}>
          <label>
            {t('form.fullName')}
            <input
              type="text"
              value={name}
              onChange={(e) => definirNom(e.target.value)}
              placeholder={`${t('dash.patients.exampleAbbr')} Sara Bennani`}
              required
              autoFocus
            />
          </label>

          {/* Date de naissance (Jour / Mois / Année) */}
          <div className="birth-date-group">
            <span className="birth-date-label">{t('dash.patients.birthDateOptional')}</span>
            <div className="birth-date-row">
              <select
                aria-label={t('dash.patients.birthDayAria')}
                value={birthDay}
                onChange={(e) => {
                  definirJourNaissance(e.target.value);
                  definirErreur('');
                }}
              >
                <option value="">{t('dash.patients.day')}</option>
                {daysList.map((d) => (
                  <option key={d} value={d}>{d}</option>
                ))}
              </select>

              <select
                aria-label={t('dash.patients.birthMonthAria')}
                value={birthMonth}
                onChange={(e) => {
                  definirMoisNaissance(e.target.value);
                  definirErreur('');
                }}
              >
                <option value="">{t('dash.patients.month')}</option>
                {monthsList.map((m) => (
                  <option key={m.value} value={m.value}>{t(m.labelKey)}</option>
                ))}
              </select>

              <input
                type="number"
                aria-label={t('dash.patients.birthYearAria')}
                min="1900"
                max={currentYear}
                value={birthYear}
                onChange={(e) => {
                  definirAnneeNaissance(e.target.value);
                  definirErreur('');
                }}
                placeholder={`${t('common.year')} (${t('dash.patients.exampleAbbr')} 1995)`}
              />
            </div>
          </div>

          <div className="appointment-form-row">
            <label>
              {t('dash.patients.ageAutoLabel')}
              <input
                type="text"
                readOnly
                className="readonly-age-input"
                value={ageDisplay}
                aria-label={t('dash.patients.ageAutoAria')}
              />
            </label>
            <label>
              {t('dash.patients.gender')}
              <select value={gender} onChange={(e) => definirGenre(e.target.value)}>
                <option value="Femme">{t('dash.patients.genderFemale')}</option>
                <option value="Homme">{t('dash.patients.genderMale')}</option>
                <option value="Non précisé">{t('dash.patients.genderUnspecified')}</option>
              </select>
            </label>
          </div>

          <div className="appointment-form-row">
            <label>
              {t('dash.patients.phoneOptional')}
              <input
                type="tel"
                value={phone}
                onChange={(e) => definirTelephone(e.target.value)}
                placeholder="+212 6 00 00 00 00"
              />
            </label>
            <label>
              {t('dash.patients.emailOptional')}
              <input
                type="email"
                name="email"
                value={email}
                onChange={(e) => definirCourriel(e.target.value)}
                placeholder="patient@example.com"
              />
            </label>
          </div>

          <div className="appointment-form-row">
            <label>
              {t('dash.patients.bloodGroup')}
              <select value={bloodGroup} onChange={(e) => definirGroupeSanguin(e.target.value)}>
                <option value="Non renseigné">{t('dash.patients.notSpecified')}</option>
                <option value="A+">A+</option>
                <option value="A-">A-</option>
                <option value="B+">B+</option>
                <option value="B-">B-</option>
                <option value="AB+">AB+</option>
                <option value="AB-">AB-</option>
                <option value="O+">O+</option>
                <option value="O-">O-</option>
              </select>
            </label>
            <label>
              {t('common.status')}
              <select value={status} onChange={(e) => definirStatut(e.target.value)}>
                <option value="Nouveau">{t('dash.patients.statusNew')}</option>
                <option value="Actif">{t('dash.patients.statusActive')}</option>
              </select>
            </label>
          </div>

          <label>
            {t('dash.patients.addressOptional')}
            <input
              type="text"
              value={address}
              onChange={(e) => definirAdresse(e.target.value)}
              placeholder={`${t('dash.patients.exampleAbbr')} Casablanca`}
            />
          </label>

          <label>
            {t('dash.patients.allergiesOptional')}
            <input
              type="text"
              value={allergies}
              onChange={(e) => definirAllergies(e.target.value)}
              placeholder={t('dash.patients.allergiesPlaceholder')}
            />
          </label>

          {error && <p className="billing-form-error" role="alert">{error}</p>}

          <div className="appointment-form-actions">
            <button type="button" className="calendar-today" onClick={fermer}>
              {t('common.cancel')}
            </button>
            <button type="submit" className="dashboard-primary-button">
              <i className={`bi ${isEditing ? 'bi-check2' : 'bi-person-plus'}`} aria-hidden="true"></i>
              {isEditing ? t('dash.patients.saveChanges') : t('dash.patients.savePatient')}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}

// Section principale : Liste des patients avec recherche, pagination et suppression
function PatientsSection({ patients, mettreAJourPatients, apresRenommerPatient }) {
  const { t } = useLangue();
  const [formOpen, definirFormulaireOuvert] = useState(false);
  const [search, definirRecherche] = useState('');
  const [statusFilter, definirFiltreStatut] = useState('all');
  const [sortKey, definirTri] = useState('name');
  const [currentPage, definirPageActuelle] = useState(1);
  const [itemsPerPage, definirElementsParPage] = useState(10);
  const [patientToDelete, definirPatientASupprimer] = useState(null);
  const [patientToEdit, definirPatientAModifier] = useState(null);
  const [patientDetail, definirPatientDetail] = useState(null);
  const [successMessage, definirMessageSucces] = useState('');

  // 1. Filtrer les patients selon le texte recherché
  const searchLower = search.trim().toLowerCase();
  const filteredPatients = patients.filter((patient) => {
    const text = `${patient.name} ${patient.phone} ${patient.email} ${patient.allergies || ''} ${patient.address || ''} ${patient.birthDate || ''} ${patient.birthYear || ''}`.toLowerCase();
    return (!searchLower || text.includes(searchLower))
      && (statusFilter === 'all' || patient.status === statusFilter);
  });

  const patientsTries = [...filteredPatients].sort((a, b) => {
    return comparerValeurs(a[sortKey], b[sortKey]);
  });

  // 2. Découper la liste pour afficher uniquement les éléments de la page actuelle
  const startIndex = (currentPage - 1) * itemsPerPage;
  const visiblePatients = patientsTries.slice(startIndex, startIndex + itemsPerPage);

  const exporterPatientsCSV = () => {
    const colonnes = [
      t('common.name'),
      t('dash.patients.birthDate'),
      t('dash.patients.gender'),
      t('common.phone'),
      t('common.email'),
      t('dash.patients.bloodGroup'),
      t('common.status'),
      t('common.address'),
      t('dash.patients.allergies'),
    ];
    const lignes = patientsTries.map((patient) => [
      patient.name, patient.birthDate || patient.birthYear, patient.gender, patient.phone,
      patient.email, patient.bloodGroup, patient.status, patient.address, patient.allergies,
    ]);
    exporterCSV('patients.csv', colonnes, lignes);
  };

  if (patientDetail) {
    const patient = patients.find((entry) => entry.id === patientDetail.id) || patientDetail;
    return (
      <section className="patients-management">
        <EntityDetails
          title={patient.name}
          subtitle={`${t('dash.patients.recordPrefix')} · ${traduireStatut(patient.status, t)}`}
          fields={[
            { label: t('dash.patients.birthDate'), value: patient.birthDate || patient.birthYear },
            { label: t('dash.patients.age'), value: afficherAge(patient.birthDate, patient.birthYear) },
            { label: t('common.phone'), value: patient.phone },
            { label: t('common.email'), value: patient.email },
            { label: t('dash.patients.gender'), value: traduireValeurPatient(patient.gender, t) },
            { label: t('dash.patients.bloodGroup'), value: traduireValeurPatient(patient.bloodGroup, t) },
            { label: t('common.address'), value: patient.address },
            { label: t('dash.patients.allergies'), value: traduireValeurPatient(patient.allergies, t) },
          ]}
          onBack={() => definirPatientDetail(null)}
          onEdit={() => {
            definirPatientDetail(null);
            definirPatientAModifier(patient);
          }}
          onDelete={() => {
            definirPatientDetail(null);
            definirPatientASupprimer(patient);
          }}
        />
        {patientToDelete && (
          <ConfirmDeleteModal
            itemName={patientToDelete.name}
            itemType={t('dash.patients.deleteItemType')}
            annuler={() => definirPatientASupprimer(null)}
            confirmer={confirmerSuppressionPatient}
          />
        )}
      </section>
    );
  }

  // 3. Supprimer un patient après confirmation dans la modal
  const confirmerSuppressionPatient = () => {
    if (!patientToDelete) return;

    const updatedPatients = patients.filter((p) => p.id !== patientToDelete.id);
    mettreAJourPatients(updatedPatients);

    const remainingCount = filteredPatients.length - 1;
    const maxPage = Math.max(1, Math.ceil(remainingCount / itemsPerPage));
    if (currentPage > maxPage) {
      definirPageActuelle(maxPage);
    }

    definirMessageSucces(`${t('dash.patients.deletedSuccessPrefix')} « ${patientToDelete.name} » ${t('dash.patients.deletedSuccessSuffix')}`);
    definirPatientASupprimer(null);
  };

  // 4. Ajouter ou modifier un patient
  const enregistrerPatient = (patientData) => {
    if (patientToEdit) {
      const oldName = patientToEdit.name;
      const updatedPatients = patients.map((p) => (
        p.id === patientToEdit.id ? { ...p, ...patientData } : p
      ));
      mettreAJourPatients(updatedPatients);

      if (oldName !== patientData.name) {
        apresRenommerPatient(oldName, patientData.name);
      }

      definirMessageSucces(`${t('dash.patients.updatedSuccessPrefix')} « ${patientData.name} » ${t('dash.patients.updatedSuccessSuffix')}`);
      definirPatientAModifier(null);
    } else {
      const newPatient = {
        id: Date.now(),
        ...patientData,
        createdAt: new Date().toISOString(),
      };
      mettreAJourPatients([newPatient, ...patients]);
      definirFormulaireOuvert(false);
      definirPageActuelle(1);
      definirMessageSucces(`${t('dash.patients.addedSuccessPrefix')} « ${patientData.name} » ${t('dash.patients.addedSuccessSuffix')}`);
    }
  };

  return (
    <section className="patients-management">
      <header className="patients-heading">
        <div>
          <p className="dashboard-eyebrow">{t('dash.patients.yourClinicEyebrow')}</p>
          <h1>{t('dash.patients.title')}</h1>
          <p>{t('dash.patients.subtitle')}</p>
        </div>
        <button className="dashboard-primary-button" onClick={() => definirFormulaireOuvert(true)}>
          <i className="bi bi-person-plus" aria-hidden="true"></i>
          {t('dash.patients.addPatient')}
        </button>
      </header>

      {/* Message de confirmation après ajout, modification ou suppression */}
      {successMessage && (
        <div className="delete-success-banner" role="status">
          <span>
            <i className="bi bi-check-circle-fill" aria-hidden="true"></i>
            {successMessage}
          </span>
          <button
            type="button"
            className="delete-success-close"
            aria-label={t('dash.patients.closeMessage')}
            onClick={() => definirMessageSucces('')}
          >
            <i className="bi bi-x-lg" aria-hidden="true"></i>
          </button>
        </div>
      )}

      <section className="dashboard-panel patients-management-panel">
        <div className="patients-list-toolbar">
          <div>
            <h2>{t('dash.patients.listTitle')}</h2>
            <span>{patients.length} {t('dash.patients.patientsCount')}</span>
          </div>
          <label className="inventory-search">
            <i className="bi bi-search" aria-hidden="true"></i>
            <input
              value={search}
              onChange={(e) => {
                definirRecherche(e.target.value);
                definirPageActuelle(1);
              }}
              placeholder={t('dash.patients.searchPlaceholder')}
              aria-label={t('dash.patients.searchAria')}
            />
          </label>
        </div>
        <div className="entity-list-filters">
          <label>{t('common.status')}
            <select value={statusFilter} onChange={(e) => { definirFiltreStatut(e.target.value); definirPageActuelle(1); }}>
              <option value="all">{t('dash.patients.allStatuses')}</option>
              <option value="Nouveau">{t('dash.patients.statusNew')}</option>
              <option value="Actif">{t('dash.patients.statusActive')}</option>
            </select>
          </label>
          <label>{t('dash.patients.sortBy')}
            <select value={sortKey} onChange={(e) => definirTri(e.target.value)}>
              <option value="name">{t('common.name')}</option>
              <option value="status">{t('common.status')}</option>
              <option value="phone">{t('common.phone')}</option>
              <option value="birthYear">{t('dash.patients.birthYear')}</option>
            </select>
          </label>
          <button type="button" className="calendar-today" onClick={exporterPatientsCSV}>
            <i className="bi bi-download" aria-hidden="true"></i> {t('dash.patients.exportCsv')}
          </button>
        </div>

        <div className="dashboard-table-wrap">
          <table className="dashboard-table patients-table">
            <thead>
              <tr>
                <th>{t('dash.patients.patientColumn')}</th>
                <th>{t('dash.patients.age')}</th>
                <th>{t('common.phone')}</th>
                <th>{t('common.email')}</th>
                <th>{t('dash.patients.allergies')}</th>
                <th>{t('common.status')}</th>
                <th>{t('common.actions')}</th>
              </tr>
            </thead>
            <tbody>
              {visiblePatients.map((patient) => {
                const hasAllergy = patient.allergies && patient.allergies !== 'Aucune connue';
                const extraList = [];
                if (patient.gender && patient.gender !== 'Non précisé') extraList.push(traduireValeurPatient(patient.gender, t));
                if (patient.bloodGroup && patient.bloodGroup !== 'Non renseigné') extraList.push(traduireValeurPatient(patient.bloodGroup, t));
                if (patient.address && patient.address !== '—') extraList.push(patient.address);

                let birthInfo = '';
                if (patient.birthDate) {
                  birthInfo = `${t('dash.patients.bornOn')} ${patient.birthDate}`;
                } else if (patient.birthYear) {
                  birthInfo = `${t('dash.patients.bornIn')} ${patient.birthYear}`;
                }

                return (
                  <tr key={patient.id}>
                    <td>
                      <div className="patient-table-name">
                        <span className="patient-avatar patients-table-avatar">{patient.initials}</span>
                        <div>
                          <strong>{patient.name}</strong>
                          {extraList.length > 0 && (
                            <span className="patient-table-meta">{extraList.join(' · ')}</span>
                          )}
                        </div>
                      </div>
                    </td>
                    <td>
                      <div className="patient-age-cell">
                        <strong>{afficherAge(patient.birthDate, patient.birthYear)}</strong>
                        {birthInfo && <span>{birthInfo}</span>}
                      </div>
                    </td>
                    <td>{patient.phone}</td>
                    <td>{patient.email}</td>
                    <td>
                      {hasAllergy ? (
                        <span className="table-badge badge-danger">{patient.allergies}</span>
                      ) : (
                        <span className="allergy-none">{t('dash.patients.noKnownAllergies')}</span>
                      )}
                    </td>
                    <td>
                      <span className={`table-badge ${patient.status === 'Nouveau' ? 'badge-info' : 'badge-success'}`}>
                        {traduireStatut(patient.status, t)}
                      </span>
                    </td>
                    <td className="patient-table-actions">
                      <button type="button" className="text-button" onClick={() => definirPatientDetail(patient)}>{t('dash.patients.details')}</button>
                      <button
                        type="button"
                        className="btn-edit-row"
                        aria-label={`${t('dash.patients.editPatient')} ${patient.name}`}
                        onClick={() => definirPatientAModifier(patient)}
                      >
                        <i className="bi bi-pencil" aria-hidden="true"></i>{t('common.edit')}
                      </button>
                      <button
                        type="button"
                        className="btn-delete-row"
                        aria-label={`${t('dash.patients.deletePatientAria')} ${patient.name}`}
                        onClick={() => definirPatientASupprimer(patient)}
                      >
                        <i className="bi bi-trash" aria-hidden="true"></i>{t('common.delete')}
                      </button>
                    </td>
                  </tr>
                );
              })}

              {filteredPatients.length === 0 && (
                <tr>
                  <td className="inventory-empty" colSpan="7">
                    {patients.length
                      ? t('dash.patients.noSearchResults')
                      : t('dash.patients.noRegisteredPatients')}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <PaginationBar
          page={currentPage}
          totalItems={filteredPatients.length}
          itemsPerPage={itemsPerPage}
          changerPage={definirPageActuelle}
          changerNombreParPage={(value) => {
            definirElementsParPage(value);
            definirPageActuelle(1);
          }}
        />
      </section>

      {patientToDelete && (
        <ConfirmDeleteModal
          itemName={patientToDelete.name}
          itemType={t('dash.patients.deleteItemType')}
          annuler={() => definirPatientASupprimer(null)}
          confirmer={confirmerSuppressionPatient}
        />
      )}

      {(formOpen || patientToEdit) && (
        <PatientFormModal
          key={patientToEdit ? `edit-${patientToEdit.id}` : 'add-patient'}
          patient={patientToEdit}
          fermer={() => {
            definirFormulaireOuvert(false);
            definirPatientAModifier(null);
          }}
          enregistrer={enregistrerPatient}
        />
      )}
    </section>
  );
}

export default PatientsSection;
