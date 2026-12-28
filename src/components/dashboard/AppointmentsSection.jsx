import { useState } from 'react';
import { ajouterJours, formaterCleDate, estMemeJour, debutDeSemaine } from './dashboardHelpers';
import { comparerValeurs, exporterCSV } from './dashboardHelpers';
import PaginationBar from './PaginationBar';
import ConfirmDeleteModal from './ConfirmDeleteModal';
import EntityDetails from './EntityDetails';
import { useLangue } from '../../i18n/i18n.jsx';

const appointmentColors = ['blue', 'purple', 'green', 'orange'];
const hoursList = ['09:00', '10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00', '17:00'];
const weekdayKeys = [
  'dash.appointments.mon',
  'dash.appointments.tue',
  'dash.appointments.wed',
  'dash.appointments.thu',
  'dash.appointments.fri',
  'dash.appointments.sat',
  'dash.appointments.sun',
];
const weekdayInitialKeys = [
  'dash.appointments.monInit',
  'dash.appointments.tueInit',
  'dash.appointments.wedInit',
  'dash.appointments.thuInit',
  'dash.appointments.friInit',
  'dash.appointments.satInit',
  'dash.appointments.sunInit',
];

// Section Rendez-vous : calendrier Jour / Semaine + formulaire d'ajout
function AppointmentsSection({ appointments, mettreAJourRendezVous }) {
  const { langue, t } = useLangue();
  const dateLocale = langue === 'ar' ? 'ar-MA' : langue === 'en' ? 'en-GB' : 'fr-FR';
  const statutLibelle = (statut) => statut === 'En attente'
    ? t('dash.appointments.pending')
    : statut === 'Confirmé' ? t('dash.appointments.confirmed')
      : statut === 'Terminé' ? t('dash.appointments.completed')
        : statut === 'Annulé' ? t('dash.appointments.cancelled') : statut;
  const [todayDate] = useState(() => new Date());
  const [selectedDate, definirDateSelectionnee] = useState(() => new Date());
  const [visibleMonth, definirMoisAffiche] = useState(() => new Date());
  const [view, definirVue] = useState('day');
  const [formOpen, definirFormulaireOuvert] = useState(false);
  const [appointmentToEdit, definirRendezVousAModifier] = useState(null);
  const [appointmentToDelete, definirRendezVousASupprimer] = useState(null);
  const [appointmentDetail, definirDetailRendezVous] = useState(null);
  const [dateValue, definirDateFormulaire] = useState(() => formaterCleDate(new Date()));
  const [search, definirRecherche] = useState('');
  const [statusFilter, definirFiltreStatut] = useState('all');
  const [dateFilter, definirFiltreDate] = useState('all');
  const [sortKey, definirTri] = useState('date');
  const [currentPage, definirPageActuelle] = useState(1);
  const [itemsPerPage, definirElementsParPage] = useState(10);
  const [successMessage, definirMessageSucces] = useState('');
  const [formError, definirErreurFormulaire] = useState('');

  // États simples pour les champs du modal "Nouveau rendez-vous"
  const [patientName, definirNomPatient] = useState('');
  const [startTime, definirHeureDebut] = useState('09:00');
  const [reason, definirMotif] = useState('');
  const [status, definirStatut] = useState('Confirmé');

  // Calcul des 7 jours de la semaine en cours
  const weekStart = debutDeSemaine(selectedDate);
  const weekDays = [];
  for (let i = 0; i < 7; i++) {
    weekDays.push(ajouterJours(weekStart, i));
  }

  const columns = view === 'day'
    ? [{ id: 'day', name: t('dash.nav.appointments'), date: selectedDate }]
    : weekDays.map((date, index) => ({
        id: String(index),
        date,
        label: t(weekdayKeys[(date.getDay() + 6) % 7]),
      }));

  // Données du petit calendrier mensuel à droite
  const monthStart = new Date(visibleMonth.getFullYear(), visibleMonth.getMonth(), 1);
  const monthDayCount = new Date(visibleMonth.getFullYear(), visibleMonth.getMonth() + 1, 0).getDate();
  const monthOffset = (monthStart.getDay() + 6) % 7;

  const emptyCells = [];
  for (let i = 0; i < monthOffset; i++) {
    emptyCells.push(i);
  }

  const monthDays = [];
  for (let day = 1; day <= monthDayCount; day++) {
    monthDays.push(day);
  }

  const calendarTitle = view === 'day'
    ? selectedDate.toLocaleDateString(dateLocale, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
    : `${weekDays[0].toLocaleDateString(dateLocale, { day: 'numeric', month: 'short' })} – ${weekDays[6].toLocaleDateString(dateLocale, { day: 'numeric', month: 'short', year: 'numeric' })}`;

  // Récupérer les rendez-vous d'une colonne triés par heure
  const obtenirRendezVousColonne = (column) => {
    const columnDate = formaterCleDate(column.date);
    return appointments
      .filter((item) => item.date === columnDate)
      .sort((a, b) => a.start.localeCompare(b.start));
  };

  // Avancer ou reculer la date
  const changerDate = (daysAmount) => {
    const nextDate = ajouterJours(selectedDate, daysAmount);
    definirDateSelectionnee(nextDate);
    definirMoisAffiche(new Date(nextDate.getFullYear(), nextDate.getMonth(), 1));
  };

  // Ajouter un rendez-vous
  const ajouterRendezVous = (e) => {
    e.preventDefault();
    if (!patientName.trim() || !reason.trim() || !dateValue || !hoursList.includes(startTime)) {
      definirErreurFormulaire(t('dash.appointments.formError'));
      return;
    }

    const newAppointment = {
      ...(appointmentToEdit || {}),
      id: appointmentToEdit ? appointmentToEdit.id : Date.now(),
      date: dateValue,
      start: startTime,
      duration: 60,
      patient: patientName.trim(),
      reason: reason.trim(),
      status,
      color: appointmentToEdit ? appointmentToEdit.color : appointmentColors[appointments.length % appointmentColors.length],
    };

    mettreAJourRendezVous(appointmentToEdit
      ? appointments.map((appointment) => appointment.id === appointmentToEdit.id ? newAppointment : appointment)
      : [...appointments, newAppointment]);
    definirFormulaireOuvert(false);
    definirRendezVousAModifier(null);
    definirErreurFormulaire('');
    definirNomPatient('');
    definirHeureDebut('09:00');
    definirMotif('');
    definirStatut('Confirmé');
    definirMessageSucces(appointmentToEdit ? t('dash.appointments.updated') : t('dash.appointments.added'));
  };

  const ouvrirAjoutRendezVous = () => {
    definirRendezVousAModifier(null);
    definirDateFormulaire(formaterCleDate(selectedDate));
    definirNomPatient('');
    definirHeureDebut('09:00');
    definirMotif('');
    definirStatut('Confirmé');
    definirErreurFormulaire('');
    definirFormulaireOuvert(true);
  };

  const ouvrirModificationRendezVous = (appointment) => {
    definirRendezVousAModifier(appointment);
    definirDateFormulaire(appointment.date);
    definirNomPatient(appointment.patient);
    definirHeureDebut(appointment.start);
    definirMotif(appointment.reason);
    definirStatut(appointment.status);
    definirErreurFormulaire('');
    definirFormulaireOuvert(true);
  };

  const confirmerSuppressionRendezVous = () => {
    if (!appointmentToDelete) return;
    mettreAJourRendezVous(appointments.filter((appointment) => appointment.id !== appointmentToDelete.id));
    definirMessageSucces(`${t('dash.appointments.deleteSuccessPrefix')} ${appointmentToDelete.patient}${t('dash.appointments.deleteSuccessSuffix')}`);
    definirRendezVousASupprimer(null);
  };

  const rendezVousFiltres = [...appointments]
    .filter((appointment) => (
      `${appointment.patient} ${appointment.reason}`.toLowerCase().includes(search.trim().toLowerCase())
      && (statusFilter === 'all' || appointment.status === statusFilter)
      && (dateFilter === 'all'
        || (dateFilter === 'today' && appointment.date === formaterCleDate(todayDate))
        || (dateFilter === 'upcoming' && appointment.date >= formaterCleDate(todayDate))
        || (dateFilter === 'past' && appointment.date < formaterCleDate(todayDate))
        || (dateFilter === 'week' && appointment.date >= formaterCleDate(debutDeSemaine(todayDate))
          && appointment.date <= formaterCleDate(ajouterJours(debutDeSemaine(todayDate), 6))))
    ))
    .sort((a, b) => {
      return comparerValeurs(a[sortKey], b[sortKey]);
    });
  const rendezVousVisibles = rendezVousFiltres.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

  const exporterRendezVousCSV = () => exporterCSV(
    'rendez-vous.csv',
    [t('dash.appointments.patient'), t('dash.appointments.date'), t('dash.appointments.time'), t('dash.appointments.reason'), t('common.status')],
    rendezVousFiltres.map((appointment) => [appointment.patient, appointment.date, appointment.start, appointment.reason, statutLibelle(appointment.status)])
  );

  const ouvrirAjoutDepuisPlanning = () => ouvrirAjoutRendezVous();

  if (appointmentDetail) {
    const appointment = appointments.find((entry) => entry.id === appointmentDetail.id) || appointmentDetail;
    return (
      <section className="appointments-page">
        <EntityDetails
          title={`${t('dash.nav.appointments')} · ${appointment.patient}`}
          subtitle={`${appointment.date} ${t('dash.appointments.at')} ${appointment.start}`}
          fields={[
            { label: t('dash.appointments.patient'), value: appointment.patient },
            { label: t('dash.appointments.date'), value: appointment.date },
            { label: t('dash.appointments.time'), value: appointment.start },
            { label: t('dash.appointments.reason'), value: appointment.reason },
            { label: t('common.status'), value: statutLibelle(appointment.status) },
          ]}
          onBack={() => definirDetailRendezVous(null)}
          onEdit={() => { definirDetailRendezVous(null); ouvrirModificationRendezVous(appointment); }}
          onDelete={() => { definirDetailRendezVous(null); definirRendezVousASupprimer(appointment); }}
        />
        {appointmentToDelete && (
          <ConfirmDeleteModal itemName={`${appointmentToDelete.patient} · ${appointmentToDelete.date} ${t('dash.appointments.at')} ${appointmentToDelete.start}`} itemType={t('dash.appointments.deleteItemType')}
            annuler={() => definirRendezVousASupprimer(null)} confirmer={confirmerSuppressionRendezVous} />
        )}
      </section>
    );
  }

  return (
    <section className="appointments-page">
      <header className="appointments-heading">
        <div>
          <p className="dashboard-eyebrow">{t('dash.appointments.eyebrow')}</p>
          <h1>{t('dash.nav.appointments')}</h1>
          <p>{t('dash.appointments.subtitle')}</p>
        </div>
        <button className="dashboard-primary-button" onClick={ouvrirAjoutDepuisPlanning}>
          <i className="bi bi-plus-lg" aria-hidden="true"></i>
          {t('dash.appointments.new')}
        </button>
      </header>

      {successMessage && <p className="delete-success-banner" role="status">{successMessage}</p>}

      <div className="appointment-toolbar">
        <div className="appointment-date-controls">
          <button className="calendar-arrow" aria-label={t('dash.appointments.prevPeriod')} onClick={() => changerDate(view === 'day' ? -1 : -7)}>
            <i className="bi bi-chevron-left" aria-hidden="true"></i>
          </button>
          <button
            className="calendar-today"
            onClick={() => {
              const now = new Date();
              definirDateSelectionnee(now);
              definirMoisAffiche(new Date(now.getFullYear(), now.getMonth(), 1));
            }}
          >
            {t('dash.appointments.today')}
          </button>
          <button className="calendar-arrow" aria-label={t('dash.appointments.nextPeriod')} onClick={() => changerDate(view === 'day' ? 1 : 7)}>
            <i className="bi bi-chevron-right" aria-hidden="true"></i>
          </button>
          <h2>{calendarTitle}</h2>
        </div>

        <div className="calendar-view-switch" role="group" aria-label={t('dash.appointments.viewMode')}>
          <button className={view === 'day' ? 'is-selected' : ''} onClick={() => definirVue('day')}>{t('dash.appointments.day')}</button>
          <button className={view === 'week' ? 'is-selected' : ''} onClick={() => definirVue('week')}>{t('dash.appointments.week')}</button>
        </div>
      </div>

      <div className="appointment-calendar-layout">
        <div className="schedule-card">
          <div className="schedule-scroll">
            <div className={`schedule-grid ${view === 'week' ? 'schedule-week-view' : ''}`}>
              <div
                className="schedule-grid-header"
                style={{ gridTemplateColumns: `54px repeat(${columns.length}, minmax(${view === 'day' ? '150px' : '96px'}, 1fr))` }}
              >
                <div className="schedule-corner"><i className="bi bi-clock" aria-hidden="true"></i></div>
                {columns.map((column) => (
                  <div
                    className={`schedule-column-heading ${view === 'week' && estMemeJour(column.date, selectedDate) ? 'is-current-day' : ''}`}
                    key={column.id}
                  >
                    {view === 'day' ? (
                      <strong>{column.name}</strong>
                    ) : (
                      <>
                        <span>{column.label}</span>
                        <strong>{column.date.getDate()}</strong>
                      </>
                    )}
                  </div>
                ))}
              </div>

              <div
                className="schedule-grid-body"
                style={{ gridTemplateColumns: `54px repeat(${columns.length}, minmax(${view === 'day' ? '150px' : '96px'}, 1fr))` }}
              >
                <div className="schedule-time-column">
                  {hoursList.map((hour) => <span key={hour}>{hour}</span>)}
                </div>

                {columns.map((column) => (
                  <div className="schedule-track" key={column.id}>
                    {obtenirRendezVousColonne(column).map((appointment) => {
                      const parts = appointment.start.split(':');
                      const hour = Number(parts[0]);
                      const minute = Number(parts[1]);
                      const top = ((hour - 9) * 60 + minute) / 60 * 66;
                      const height = Math.max(appointment.duration / 60 * 66 - 4, 42);

                      return (
                        <article
                          className={`schedule-event event-${appointment.color}`}
                          key={appointment.id}
                          style={{ top: `${top}px`, height: `${height}px` }}
                        >
                          <strong>{appointment.start} · {appointment.patient}</strong>
                          <span>{appointment.reason}</span>
                        </article>
                      );
                    })}
                  </div>
                ))}
              </div>
            </div>
          </div>
          <div className="schedule-note">
            <i className="bi bi-info-circle" aria-hidden="true"></i> {t('dash.appointments.hoursPrefix')} 09:00 {t('dash.appointments.hoursTo')} 18:00
          </div>
        </div>

        <aside className="appointment-side-panel">
          <section className="mini-calendar">
            <div className="mini-calendar-heading">
              <strong>{visibleMonth.toLocaleDateString(dateLocale, { month: 'long', year: 'numeric' })}</strong>
              <div>
                <button aria-label={t('dash.appointments.prevMonth')} onClick={() => definirMoisAffiche(new Date(visibleMonth.getFullYear(), visibleMonth.getMonth() - 1, 1))}>
                  <i className="bi bi-chevron-left" aria-hidden="true"></i>
                </button>
                <button aria-label={t('dash.appointments.nextMonth')} onClick={() => definirMoisAffiche(new Date(visibleMonth.getFullYear(), visibleMonth.getMonth() + 1, 1))}>
                  <i className="bi bi-chevron-right" aria-hidden="true"></i>
                </button>
              </div>
            </div>

            <div className="mini-calendar-grid mini-calendar-weekdays">
              {weekdayInitialKeys.map((dayKey, index) => <span key={`${dayKey}-${index}`}>{t(dayKey)}</span>)}
            </div>

            <div className="mini-calendar-grid">
              {emptyCells.map((cell) => <span key={`empty-${cell}`} />)}
              {monthDays.map((day) => {
                const date = new Date(visibleMonth.getFullYear(), visibleMonth.getMonth(), day);
                return (
                  <button
                    className={`${estMemeJour(date, selectedDate) ? 'is-selected' : ''} ${estMemeJour(date, todayDate) ? 'is-today' : ''}`}
                    key={day}
                    onClick={() => definirDateSelectionnee(date)}
                    aria-label={date.toLocaleDateString(dateLocale, { day: 'numeric', month: 'long', year: 'numeric' })}
                    aria-pressed={estMemeJour(date, selectedDate)}
                  >
                    {day}
                  </button>
                );
              })}
            </div>
          </section>
        </aside>
      </div>

      <section className="inventory-panel appointment-list-panel">
        <div className="patients-list-toolbar">
          <div><h2>{t('dash.appointments.listTitle')}</h2><span>{rendezVousFiltres.length} {t('dash.appointments.countLabel')}</span></div>
        </div>
        <div className="entity-list-filters">
          <label>{t('common.search')}
            <input value={search} onChange={(e) => { definirRecherche(e.target.value); definirPageActuelle(1); }} placeholder={t('dash.appointments.searchPlaceholder')} />
          </label>
          <label>{t('common.status')}
            <select value={statusFilter} onChange={(e) => { definirFiltreStatut(e.target.value); definirPageActuelle(1); }}>
              <option value="all">{t('dash.appointments.allStatuses')}</option>
              <option value="En attente">{t('dash.appointments.pending')}</option>
              <option value="Confirmé">{t('dash.appointments.confirmed')}</option>
              <option value="Terminé">{t('dash.appointments.completed')}</option>
              <option value="Annulé">{t('dash.appointments.cancelled')}</option>
            </select>
          </label>
          <label>{t('dash.appointments.period')}
            <select value={dateFilter} onChange={(e) => { definirFiltreDate(e.target.value); definirPageActuelle(1); }}>
              <option value="all">{t('dash.appointments.allDates')}</option>
              <option value="today">{t('dash.appointments.today')}</option>
              <option value="week">{t('dash.appointments.thisWeek')}</option>
              <option value="upcoming">{t('dash.appointments.upcoming')}</option>
              <option value="past">{t('dash.appointments.past')}</option>
            </select>
          </label>
          <label>{t('dash.appointments.sortBy')}
            <select value={sortKey} onChange={(e) => definirTri(e.target.value)}>
              <option value="date">{t('dash.appointments.date')}</option>
              <option value="patient">{t('dash.appointments.patient')}</option>
              <option value="reason">{t('dash.appointments.reason')}</option>
              <option value="status">{t('common.status')}</option>
            </select>
          </label>
          <button type="button" className="calendar-today" onClick={exporterRendezVousCSV}>
            <i className="bi bi-download" aria-hidden="true"></i> {t('dash.appointments.exportCsv')}
          </button>
        </div>
        <div className="dashboard-table-wrap">
          <table className="dashboard-table">
            <thead><tr><th>{t('dash.appointments.patient')}</th><th>{t('dash.appointments.date')}</th><th>{t('dash.appointments.time')}</th><th>{t('dash.appointments.reason')}</th><th>{t('common.status')}</th><th>{t('common.actions')}</th></tr></thead>
            <tbody>
              {rendezVousVisibles.map((appointment) => (
                <tr key={appointment.id}>
                  <td>{appointment.patient}</td><td>{appointment.date}</td><td>{appointment.start}</td><td>{appointment.reason}</td><td>{statutLibelle(appointment.status)}</td>
                  <td className="patient-table-actions">
                    <button type="button" className="text-button" onClick={() => definirDetailRendezVous(appointment)}>{t('dash.appointments.details')}</button>
                    <button type="button" className="btn-edit-row" onClick={() => ouvrirModificationRendezVous(appointment)}>{t('common.edit')}</button>
                    <button type="button" className="btn-delete-row" onClick={() => definirRendezVousASupprimer(appointment)}>{t('common.delete')}</button>
                  </td>
                </tr>
              ))}
              {!rendezVousFiltres.length && <tr><td className="inventory-empty" colSpan="6">{t('dash.appointments.emptyFiltered')}</td></tr>}
            </tbody>
          </table>
        </div>
        <PaginationBar page={currentPage} totalItems={rendezVousFiltres.length} itemsPerPage={itemsPerPage}
          changerPage={definirPageActuelle} changerNombreParPage={(value) => { definirElementsParPage(value); definirPageActuelle(1); }} />
      </section>

      {formOpen && (
        <div className="appointment-modal-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) definirFormulaireOuvert(false); }}>
          <section className="appointment-modal" role="dialog" aria-modal="true" aria-labelledby="appointment-form-title">
            <div className="appointment-modal-heading">
              <div><p className="dashboard-eyebrow">{t('dash.appointments.eyebrow')}</p><h2 id="appointment-form-title">{appointmentToEdit ? t('dash.appointments.editTitle') : t('dash.appointments.new')}</h2></div>
              <button type="button" className="modal-close" aria-label={t('common.close')} onClick={() => { definirFormulaireOuvert(false); definirRendezVousAModifier(null); }}><i className="bi bi-x-lg" aria-hidden="true"></i></button>
            </div>
            <p className="appointment-form-date">
              {t('dash.appointments.formIntro')}
            </p>
            <form onSubmit={ajouterRendezVous}>
              <label>
                {t('dash.appointments.patientName')}
                <input value={patientName} onChange={(e) => definirNomPatient(e.target.value)} required autoFocus placeholder={t('dash.appointments.patientPlaceholder')} />
              </label>
              <label>
                {t('dash.appointments.date')}
                <input type="date" value={dateValue} onChange={(e) => definirDateFormulaire(e.target.value)} required />
              </label>
              <label>
                {t('dash.appointments.time')}
                <select value={startTime} onChange={(e) => definirHeureDebut(e.target.value)}>
                  {hoursList.map((time) => <option key={time} value={time}>{time}</option>)}
                </select>
              </label>
              <label>
                {t('dash.appointments.reason')}
                <input value={reason} onChange={(e) => definirMotif(e.target.value)} required placeholder={t('dash.appointments.reasonPlaceholder')} />
              </label>
              <label>
                {t('common.status')}
                <select value={status} onChange={(e) => definirStatut(e.target.value)}>
                  <option value="En attente">{t('dash.appointments.pending')}</option>
                  <option value="Confirmé">{t('dash.appointments.confirmed')}</option>
                  <option value="Terminé">{t('dash.appointments.completed')}</option>
                  <option value="Annulé">{t('dash.appointments.cancelled')}</option>
                </select>
              </label>
              {formError && <p className="billing-form-error" role="alert">{formError}</p>}
              <div className="appointment-form-actions">
                <button type="button" className="calendar-today" onClick={() => { definirFormulaireOuvert(false); definirRendezVousAModifier(null); }}>{t('common.cancel')}</button>
                <button type="submit" className="dashboard-primary-button">{appointmentToEdit ? t('dash.appointments.saveChanges') : t('dash.appointments.addToSchedule')}</button>
              </div>
            </form>
          </section>
        </div>
      )}
      {appointmentToDelete && (
        <ConfirmDeleteModal itemName={`${appointmentToDelete.patient} · ${appointmentToDelete.date} ${t('dash.appointments.at')} ${appointmentToDelete.start}`} itemType={t('dash.appointments.deleteItemType')}
          annuler={() => definirRendezVousASupprimer(null)} confirmer={confirmerSuppressionRendezVous} />
      )}
    </section>
  );
}

export default AppointmentsSection;
