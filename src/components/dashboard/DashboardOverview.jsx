import { useState } from 'react';
import { addDays, formatCurrency, formatDateKey, getInitials, startOfWeek } from './dashboardHelpers';
import { PatientList } from './PatientsSection';

const chartColors = ['#08a9d2', '#8870d8', '#36a887', '#edae45', '#aab4c0'];

// Fonction simple : choisir la classe CSS d'un statut de rendez-vous
function getAppointmentStatusClass(status) {
  if (status === 'Confirmé') return 'is-confirmed';
  if (status === 'Annulé') return 'is-cancelled';
  if (status === 'Terminé') return 'is-completed';
  return 'is-pending';
}

// Fonction simple : total des encaissements pour un mois précis
function getRevenueForMonth(invoices, year, month) {
  let total = 0;

  for (let i = 0; i < invoices.length; i++) {
    const payments = invoices[i].payments || [];
    for (let j = 0; j < payments.length; j++) {
      const paymentDate = new Date(payments[j].date);
      if (paymentDate.getFullYear() === year && paymentDate.getMonth() === month) {
        total += payments[j].amount;
      }
    }
  }

  return total;
}

// Graphiques statistiques du tableau de bord
function DashboardCharts({ patients, appointments, currentDate }) {
  const currentWeekStart = startOfWeek(currentDate);

  // 1. Compter les motifs des rendez-vous ce mois-ci (avec un simple objet)
  const reasonCounts = {};
  for (let i = 0; i < appointments.length; i++) {
    const app = appointments[i];
    const appDate = new Date(`${app.date}T00:00:00`);
    const isSameMonth =
      appDate.getFullYear() === currentDate.getFullYear() &&
      appDate.getMonth() === currentDate.getMonth();

    if (app.status !== 'Annulé' && isSameMonth) {
      reasonCounts[app.reason] = (reasonCounts[app.reason] || 0) + 1;
    }
  }

  const reasonEntries = [];
  for (const label in reasonCounts) {
    reasonEntries.push({ label, count: reasonCounts[label] });
  }
  reasonEntries.sort((a, b) => b.count - a.count);

  let reasonTotal = 0;
  for (let i = 0; i < reasonEntries.length; i++) {
    reasonTotal += reasonEntries[i].count;
  }

  let runningPercent = 0;
  const reasonSegments = reasonEntries.slice(0, 4).map((item, index) => {
    const percent = reasonTotal ? Math.round((item.count / reasonTotal) * 100) : 0;
    const start = runningPercent;
    const end = runningPercent + (reasonTotal ? (item.count / reasonTotal) * 100 : 0);
    runningPercent = end;
    return {
      label: item.label,
      color: chartColors[index % chartColors.length],
      percentage: percent,
      start,
      end,
    };
  });

  const pieBackground = reasonTotal
    ? `conic-gradient(${reasonSegments.map((s) => `${s.color} ${s.start}% ${s.end}%`).join(', ')})`
    : '#edf1f5';

  // 2. Compter les statuts des rendez-vous
  const statusList = [
    { label: 'Confirmés', value: appointments.filter((a) => a.status === 'Confirmé').length, className: 'donut-confirmed', legendClass: 'legend-green' },
    { label: 'En attente', value: appointments.filter((a) => a.status === 'En attente').length, className: 'donut-pending', legendClass: 'legend-orange' },
    { label: 'Terminés', value: appointments.filter((a) => a.status === 'Terminé').length, className: 'donut-completed', legendClass: 'legend-cyan' },
    { label: 'Annulés', value: appointments.filter((a) => a.status === 'Annulé').length, className: 'donut-cancelled', legendClass: 'legend-muted' },
  ];

  const appointmentTotal = appointments.length;
  const donutCircumference = 2 * Math.PI * 52;
  let donutOffset = 0;
  const donutSegments = statusList.map((status) => {
    const length = appointmentTotal ? (status.value / appointmentTotal) * donutCircumference : 0;
    const segment = { ...status, length, offset: -donutOffset };
    donutOffset += length;
    return segment;
  });

  // 3. Rendez-vous par jour (Lundi à Samedi)
  const appointmentsByDay = [];
  let maxDailyCount = 5;
  for (let i = 0; i < 6; i++) {
    const date = addDays(currentWeekStart, i);
    const key = formatDateKey(date);
    const count = appointments.filter((a) => a.date === key).length;
    if (count > maxDailyCount) maxDailyCount = count;
    appointmentsByDay.push({
      day: date.toLocaleDateString('fr-FR', { weekday: 'short' }),
      count,
      x: 48 + i * 52,
    });
  }
  const barLabels = [maxDailyCount, Math.round((maxDailyCount * 2) / 3), Math.round(maxDailyCount / 3), 0];

  // 4. Nouveaux patients sur les 6 derniers mois
  const monthlyPatients = [];
  let maxPatientCount = 3;
  for (let i = 0; i < 6; i++) {
    const monthDate = new Date(currentDate.getFullYear(), currentDate.getMonth() - 5 + i, 1);
    let count = 0;

    for (let j = 0; j < patients.length; j++) {
      const createdAt = new Date(patients[j].createdAt);
      if (createdAt.getFullYear() === monthDate.getFullYear() && createdAt.getMonth() === monthDate.getMonth()) {
        count++;
      }
    }

    if (count > maxPatientCount) maxPatientCount = count;
    monthlyPatients.push({
      month: monthDate.toLocaleDateString('fr-FR', { month: 'short' }),
      count,
      x: 42 + i * 59,
    });
  }

  const chartPoints = monthlyPatients.map((m) => ({
    ...m,
    y: 145 - (m.count / maxPatientCount) * 110,
  }));
  const areaPoints = chartPoints.map((p) => `${p.x},${p.y}`).join(' ');
  const areaPath = `M ${chartPoints.map((p) => `${p.x} ${p.y}`).join(' L ')} L ${chartPoints[chartPoints.length - 1].x} 145 L ${chartPoints[0].x} 145 Z`;
  const areaLabels = [maxPatientCount, Math.round((maxPatientCount * 2) / 3), Math.round(maxPatientCount / 3), 0];

  return (
    <section className="dashboard-chart-grid" aria-label="Analyses graphiques">
      <article className="dashboard-panel dashboard-chart-panel">
        <div className="dashboard-panel-heading">
          <div><h2>Motifs des rendez-vous</h2><p>Rendez-vous non annulés · ce mois</p></div>
        </div>
        <div className="pie-chart-content">
          <div className={`pie-chart ${reasonTotal ? '' : 'pie-chart-empty'}`} style={{ background: pieBackground }} role="img" aria-label="Répartition des motifs de rendez-vous">
            {!reasonTotal && <span>0</span>}
          </div>
          <div className="dashboard-chart-legend">
            {reasonSegments.map((segment) => (
              <span key={segment.label}>
                <i className="chart-legend-dot" style={{ backgroundColor: segment.color }}></i>
                {segment.label} <strong>{segment.percentage} %</strong>
              </span>
            ))}
            {!reasonTotal && <span className="chart-empty-note">Aucun rendez-vous enregistré</span>}
          </div>
        </div>
      </article>

      <article className="dashboard-panel dashboard-chart-panel">
        <div className="dashboard-panel-heading">
          <div><h2>Statut des rendez-vous</h2><p>Répartition des consultations planifiées</p></div>
        </div>
        <div className="donut-chart-content">
          <svg className="donut-chart" viewBox="0 0 140 140" role="img" aria-label="Statut des rendez-vous">
            <circle className="donut-track" cx="70" cy="70" r="52" />
            {donutSegments.map((segment) => (
              <circle
                className={`donut-segment ${segment.className}`}
                cx="70"
                cy="70"
                r="52"
                key={segment.className}
                style={{ strokeDasharray: `${segment.length} ${donutCircumference}`, strokeDashoffset: segment.offset }}
              />
            ))}
            <text className="donut-total" x="70" y="67" textAnchor="middle">{appointmentTotal}</text>
            <text className="donut-caption" x="70" y="84" textAnchor="middle">rendez-vous</text>
          </svg>
          <div className="dashboard-chart-legend">
            {statusList.map((status) => (
              <span key={status.className}><i className={`chart-legend-dot ${status.legendClass}`}></i>{status.label} <strong>{status.value}</strong></span>
            ))}
          </div>
        </div>
      </article>

      <article className="dashboard-panel dashboard-chart-panel">
        <div className="dashboard-panel-heading">
          <div><h2>Rendez-vous par jour</h2><p>Volume des consultations cette semaine</p></div>
        </div>
        <div className="dashboard-bar-chart" role="img" aria-label="Rendez-vous par jour">
          <svg viewBox="0 0 360 170" preserveAspectRatio="none" aria-hidden="true">
            <line className="chart-grid-line" x1="28" y1="25" x2="355" y2="25" />
            <line className="chart-grid-line" x1="28" y1="65" x2="355" y2="65" />
            <line className="chart-grid-line" x1="28" y1="105" x2="355" y2="105" />
            <line className="chart-grid-line" x1="28" y1="145" x2="355" y2="145" />
            {barLabels.map((label, index) => <text className="bar-axis-label" x="0" y={29 + index * 40} key={`${label}-${index}`}>{label}</text>)}
            {appointmentsByDay.map(({ day, count, x }) => {
              const height = (count / maxDailyCount) * 120;
              return (
                <g key={day}>
                  <rect className="bar-chart-bar" x={x} y={145 - height} width="29" height={height} rx="5" />
                  <text className="bar-value-label" x={x + 14.5} y={139 - height} textAnchor="middle">{count}</text>
                  <text className="bar-day-label" x={x + 14.5} y="164" textAnchor="middle">{day}</text>
                </g>
              );
            })}
          </svg>
        </div>
      </article>

      <article className="dashboard-panel dashboard-chart-panel">
        <div className="dashboard-panel-heading">
          <div><h2>Nouveaux patients</h2><p>Inscriptions enregistrées · 6 derniers mois</p></div>
        </div>
        <div className="dashboard-area-chart" role="img" aria-label="Nouveaux patients par mois">
          <svg viewBox="0 0 360 170" preserveAspectRatio="none" aria-hidden="true">
            <defs>
              <linearGradient id="patientAreaFill" x1="0" x2="0" y1="0" y2="1">
                <stop offset="0%" stopColor="#8870d8" stopOpacity=".28" />
                <stop offset="100%" stopColor="#8870d8" stopOpacity=".02" />
              </linearGradient>
            </defs>
            <line className="chart-grid-line" x1="27" y1="25" x2="355" y2="25" />
            <line className="chart-grid-line" x1="27" y1="65" x2="355" y2="65" />
            <line className="chart-grid-line" x1="27" y1="105" x2="355" y2="105" />
            <line className="chart-grid-line" x1="27" y1="145" x2="355" y2="145" />
            {areaLabels.map((label, index) => <text className="bar-axis-label" x="0" y={29 + index * 40} key={`${label}-${index}`}>{label}</text>)}
            <path className="area-chart-fill" d={areaPath} />
            <polyline className="area-chart-line" points={areaPoints} />
            {chartPoints.map(({ month, count, x, y }) => (
              <g key={month}>
                <circle className="area-chart-point" cx={x} cy={y} r="4" />
                <text className="bar-day-label" x={x} y="164" textAnchor="middle">{month}</text>
                <title>{month}: {count} nouveau(x) patient(s)</title>
              </g>
            ))}
          </svg>
        </div>
      </article>
    </section>
  );
}

// Vue générale du Dashboard (statistiques, revenus, rendez-vous du jour, graphiques, patients récents)
function DashboardOverview({ patients, appointments, invoices, inventoryAlertCount, onNavigate }) {
  const [today] = useState(() => new Date());
  const todayKey = formatDateKey(today);
  const todayLabel = today.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });

  const todayAppointments = appointments
    .filter((a) => a.date === todayKey)
    .sort((a, b) => a.start.localeCompare(b.start));

  const completedToday = todayAppointments.filter((a) => a.status === 'Terminé').length;
  const newPatientsCount = patients.filter((p) => p.status === 'Nouveau').length;

  // Revenus du mois actuel et du mois précédent
  const currentMonthRevenue = getRevenueForMonth(invoices, today.getFullYear(), today.getMonth());
  const prevMonthDate = new Date(today.getFullYear(), today.getMonth() - 1, 1);
  const prevMonthRevenue = getRevenueForMonth(invoices, prevMonthDate.getFullYear(), prevMonthDate.getMonth());

  let revenueTrend = 'Aucun encaissement ce mois';
  if (prevMonthRevenue > 0) {
    const diffPercent = ((currentMonthRevenue - prevMonthRevenue) / prevMonthRevenue) * 100;
    const sign = diffPercent > 0 ? '+' : '';
    revenueTrend = `${sign}${diffPercent.toFixed(1)} % vs mois dernier`;
  } else if (currentMonthRevenue > 0) {
    revenueTrend = 'Nouveau ce mois';
  }

  const revenueTrendIcon = currentMonthRevenue >= prevMonthRevenue ? 'bi-arrow-up-right' : 'bi-arrow-down-right';

  // Calcul des revenus des 8 derniers mois pour la courbe
  const revenueMonths = [];
  let maxRevenue = 0;
  for (let i = 0; i < 8; i++) {
    const monthDate = new Date(today.getFullYear(), today.getMonth() - 7 + i, 1);
    const amount = getRevenueForMonth(invoices, monthDate.getFullYear(), monthDate.getMonth());
    if (amount > maxRevenue) maxRevenue = amount;
    const label = monthDate.toLocaleDateString('fr-FR', { month: 'short' });
    revenueMonths.push({ label: label[0].toUpperCase() + label.slice(1), amount });
  }

  const revenueScale = maxRevenue || 1;
  const pointList = revenueMonths.map((m, index) => {
    const x = (index * 336) / (revenueMonths.length - 1);
    const y = maxRevenue ? 80 - (m.amount / revenueScale) * 60 : 80;
    return `${x},${y}`;
  });
  const revenuePoints = pointList.join(' ');
  const revenueAreaPath = `M ${pointList.join(' L ')} L 336 100 L 0 100 Z`;

  const yLabels = maxRevenue
    ? [Math.round(maxRevenue), Math.round((maxRevenue * 2) / 3), Math.round(maxRevenue / 3), 0]
    : [0, 0, 0, 0];

  return (
    <>
      <section className="dashboard-stats" aria-label="Statistiques générales">
        <article className="dashboard-stat-card">
          <div className="dashboard-stat-icon patients-icon"><i className="bi bi-people" aria-hidden="true"></i></div>
          <span className="dashboard-stat-label">Total patients</span>
          <strong>{patients.length}</strong>
          <span className="dashboard-stat-note">Patients enregistrés</span>
        </article>
        <article className="dashboard-stat-card">
          <div className="dashboard-stat-icon appointments-icon"><i className="bi bi-calendar2-check" aria-hidden="true"></i></div>
          <span className="dashboard-stat-label">Rendez-vous aujourd’hui</span>
          <strong>{todayAppointments.length}</strong>
          <span className="dashboard-stat-note">{todayAppointments.length} rendez-vous programmés</span>
        </article>
        <article className="dashboard-stat-card">
          <div className="dashboard-stat-icon revenue-icon"><i className="bi bi-cash-coin" aria-hidden="true"></i></div>
          <span className="dashboard-stat-label">Revenus ce mois</span>
          <strong>{formatCurrency(currentMonthRevenue)}</strong>
          <span className="dashboard-stat-note"><i className={`bi ${revenueTrendIcon}`} aria-hidden="true"></i> {revenueTrend}</span>
        </article>
        <article className="dashboard-stat-card">
          <div className="dashboard-stat-icon new-patients-icon"><i className="bi bi-person-plus" aria-hidden="true"></i></div>
          <span className="dashboard-stat-label">Nouveaux patients</span>
          <strong>{newPatientsCount}</strong>
          <span className="dashboard-stat-note">À suivre</span>
        </article>
        <article className="dashboard-stat-card">
          <div className="dashboard-stat-icon treatments-icon"><i className="bi bi-clipboard2-check" aria-hidden="true"></i></div>
          <span className="dashboard-stat-label">Soins réalisés</span>
          <strong>{completedToday}</strong>
          <span className="dashboard-stat-note">Aujourd’hui</span>
        </article>
        <article className="dashboard-stat-card">
          <div className="dashboard-stat-icon stock-alert-icon"><i className="bi bi-exclamation-triangle" aria-hidden="true"></i></div>
          <span className="dashboard-stat-label">Alertes de stock</span>
          <strong>{inventoryAlertCount}</strong>
          <span className="dashboard-stat-note">Produits à réapprovisionner</span>
        </article>
      </section>

      <section className="dashboard-overview-grid">
        <article className="dashboard-panel revenue-panel">
          <div className="dashboard-panel-heading">
            <div>
              <h2>Revenus du cabinet</h2>
              <p>Encaissements des factures · 8 derniers mois</p>
            </div>
            <span className="dashboard-period">8 derniers mois</span>
          </div>
          <div className="revenue-total">
            {formatCurrency(currentMonthRevenue)}
            <span className={currentMonthRevenue < prevMonthRevenue ? 'is-negative' : ''}>{revenueTrend}</span>
          </div>
          <div className="revenue-chart" role="img" aria-label="Courbe des revenus des 8 derniers mois">
            <div className="chart-y-labels">
              {yLabels.map((label, index) => <span key={`${label}-${index}`}>{label}</span>)}
            </div>
            <svg viewBox="0 0 336 100" preserveAspectRatio="none" aria-hidden="true">
              <defs>
                <linearGradient id="revenueFill" x1="0" x2="0" y1="0" y2="1">
                  <stop offset="0%" stopColor="#00bfff" stopOpacity=".22" />
                  <stop offset="100%" stopColor="#00bfff" stopOpacity="0" />
                </linearGradient>
              </defs>
              <path d={revenueAreaPath} fill="url(#revenueFill)" />
              <polyline points={revenuePoints} fill="none" stroke="#00a9dc" strokeWidth="3" vectorEffect="non-scaling-stroke" />
              {pointList.map((point) => {
                const [cx, cy] = point.split(',');
                return <circle key={point} cx={cx} cy={cy} r="3.5" fill="#fff" stroke="#00a9dc" strokeWidth="2" vectorEffect="non-scaling-stroke" />;
              })}
            </svg>
            <div className="chart-x-labels">
              {revenueMonths.map((m) => <span key={m.label}>{m.label}</span>)}
            </div>
          </div>
        </article>

        <article className="dashboard-panel appointments-panel">
          <div className="dashboard-panel-heading">
            <div>
              <h2>Rendez-vous du jour</h2>
              <p className="dashboard-date-label">{todayLabel} · {todayAppointments.length} rendez-vous</p>
            </div>
            <button className="text-button" onClick={() => onNavigate('appointments')}>
              {todayAppointments.length ? 'Tout voir' : 'Ajouter'} <i className="bi bi-arrow-right" aria-hidden="true"></i>
            </button>
          </div>
          <div className="appointment-list">
            {todayAppointments.length === 0 && <p className="appointment-list-empty">Aucun rendez-vous prévu aujourd’hui.</p>}
            {todayAppointments.slice(0, 4).map((appointment) => (
              <div className="appointment-row" key={appointment.id}>
                <time>{appointment.start}</time>
                <span className="appointment-avatar">{getInitials(appointment.patient)}</span>
                <div className="appointment-patient">
                  <strong>{appointment.patient}</strong>
                  <span>{appointment.reason}</span>
                </div>
                <span className={`appointment-status ${getAppointmentStatusClass(appointment.status)}`}>
                  {appointment.status}
                </span>
              </div>
            ))}
          </div>
        </article>
      </section>

      <DashboardCharts patients={patients} appointments={appointments} currentDate={today} />

      <section className="dashboard-panel recent-patients-panel">
        <div className="dashboard-panel-heading">
          <div>
            <h2>Patients récents</h2>
            <p>Les dernières activités de vos patients</p>
          </div>
          <button className="text-button" onClick={() => onNavigate('patients')}>
            Voir tous les patients <i className="bi bi-arrow-right" aria-hidden="true"></i>
          </button>
        </div>
        <PatientList patients={patients} />
      </section>
    </>
  );
}

export default DashboardOverview;
