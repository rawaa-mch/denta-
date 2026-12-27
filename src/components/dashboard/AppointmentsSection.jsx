import { useState } from 'react';
import { ajouterJours, formaterCleDate, estMemeJour, debutDeSemaine } from './dashboardHelpers';

const appointmentColors = ['blue', 'purple', 'green', 'orange'];
const hoursList = ['09:00', '10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00', '17:00'];

// Section Rendez-vous : calendrier Jour / Semaine + formulaire d'ajout
function AppointmentsSection({ appointments, mettreAJourRendezVous }) {
  const [todayDate] = useState(() => new Date());
  const [selectedDate, definirDateSelectionnee] = useState(() => new Date());
  const [visibleMonth, definirMoisAffiche] = useState(() => new Date());
  const [view, definirVue] = useState('day');
  const [formOpen, definirFormulaireOuvert] = useState(false);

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
    ? [{ id: 'day', name: 'Rendez-vous', date: selectedDate }]
    : weekDays.map((date, index) => ({
        id: String(index),
        date,
        label: date.toLocaleDateString('fr-FR', { weekday: 'short' }),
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
    ? selectedDate.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
    : `${weekDays[0].toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })} – ${weekDays[6].toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' })}`;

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
    if (!patientName.trim() || !reason.trim()) return;

    const newAppointment = {
      id: Date.now(),
      date: formaterCleDate(selectedDate),
      start: startTime,
      duration: 60,
      patient: patientName.trim(),
      reason: reason.trim(),
      status,
      color: appointmentColors[appointments.length % appointmentColors.length],
    };

    mettreAJourRendezVous([...appointments, newAppointment]);
    definirFormulaireOuvert(false);
    definirNomPatient('');
    definirHeureDebut('09:00');
    definirMotif('');
    definirStatut('Confirmé');
  };

  return (
    <section className="appointments-page">
      <header className="appointments-heading">
        <div>
          <p className="dashboard-eyebrow">PLANNING</p>
          <h1>Rendez-vous</h1>
          <p>Organisez les consultations et suivez le planning.</p>
        </div>
        <button className="dashboard-primary-button" onClick={() => definirFormulaireOuvert(true)}>
          <i className="bi bi-plus-lg" aria-hidden="true"></i>
          Nouveau rendez-vous
        </button>
      </header>

      <div className="appointment-toolbar">
        <div className="appointment-date-controls">
          <button className="calendar-arrow" aria-label="Période précédente" onClick={() => changerDate(view === 'day' ? -1 : -7)}>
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
            Aujourd’hui
          </button>
          <button className="calendar-arrow" aria-label="Période suivante" onClick={() => changerDate(view === 'day' ? 1 : 7)}>
            <i className="bi bi-chevron-right" aria-hidden="true"></i>
          </button>
          <h2>{calendarTitle}</h2>
        </div>

        <div className="calendar-view-switch" role="group" aria-label="Mode d’affichage">
          <button className={view === 'day' ? 'is-selected' : ''} onClick={() => definirVue('day')}>Jour</button>
          <button className={view === 'week' ? 'is-selected' : ''} onClick={() => definirVue('week')}>Semaine</button>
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
            <i className="bi bi-info-circle" aria-hidden="true"></i> Horaires de 09:00 à 18:00
          </div>
        </div>

        <aside className="appointment-side-panel">
          <section className="mini-calendar">
            <div className="mini-calendar-heading">
              <strong>{visibleMonth.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' })}</strong>
              <div>
                <button aria-label="Mois précédent" onClick={() => definirMoisAffiche(new Date(visibleMonth.getFullYear(), visibleMonth.getMonth() - 1, 1))}>
                  <i className="bi bi-chevron-left" aria-hidden="true"></i>
                </button>
                <button aria-label="Mois suivant" onClick={() => definirMoisAffiche(new Date(visibleMonth.getFullYear(), visibleMonth.getMonth() + 1, 1))}>
                  <i className="bi bi-chevron-right" aria-hidden="true"></i>
                </button>
              </div>
            </div>

            <div className="mini-calendar-grid mini-calendar-weekdays">
              {['L', 'M', 'M', 'J', 'V', 'S', 'D'].map((day, index) => <span key={`${day}-${index}`}>{day}</span>)}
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
                    aria-label={date.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })}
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

      {formOpen && (
        <div className="appointment-modal-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) definirFormulaireOuvert(false); }}>
          <section className="appointment-modal" role="dialog" aria-modal="true" aria-labelledby="appointment-form-title">
            <div className="appointment-modal-heading">
              <div><p className="dashboard-eyebrow">PLANNING</p><h2 id="appointment-form-title">Nouveau rendez-vous</h2></div>
              <button type="button" className="modal-close" aria-label="Fermer" onClick={() => definirFormulaireOuvert(false)}><i className="bi bi-x-lg" aria-hidden="true"></i></button>
            </div>
            <p className="appointment-form-date">
              {selectedDate.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
            </p>
            <form onSubmit={ajouterRendezVous}>
              <label>
                Nom du patient
                <input value={patientName} onChange={(e) => definirNomPatient(e.target.value)} required autoFocus placeholder="Ex. Sara Bennani" />
              </label>
              <label>
                Heure
                <select value={startTime} onChange={(e) => definirHeureDebut(e.target.value)}>
                  {hoursList.map((time) => <option key={time} value={time}>{time}</option>)}
                </select>
              </label>
              <label>
                Motif
                <input value={reason} onChange={(e) => definirMotif(e.target.value)} required placeholder="Ex. Consultation" />
              </label>
              <label>
                Statut
                <select value={status} onChange={(e) => definirStatut(e.target.value)}>
                  <option>En attente</option>
                  <option>Confirmé</option>
                  <option>Terminé</option>
                  <option>Annulé</option>
                </select>
              </label>
              <div className="appointment-form-actions">
                <button type="button" className="calendar-today" onClick={() => definirFormulaireOuvert(false)}>Annuler</button>
                <button type="submit" className="dashboard-primary-button">Ajouter au planning</button>
              </div>
            </form>
          </section>
        </div>
      )}
    </section>
  );
}

export default AppointmentsSection;
