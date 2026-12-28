import { useState } from 'react';
import { useLangue } from '../../i18n/i18n.jsx';
import { ajouterJours, formaterMontant, formaterCleDate, obtenirInitiales, debutDeSemaine } from './dashboardHelpers';
import { PatientList } from './PatientsSection';

const chartColors = ['#08a9d2', '#8870d8', '#36a887', '#edae45', '#aab4c0'];

function obtenirLocale(langue) {
  return langue === 'ar' ? 'ar-MA' : langue === 'en' ? 'en-GB' : 'fr-FR';
}

// Fonction simple : choisir la classe CSS d'un statut de rendez-vous
function classeStatutRendezVous(status) {
  if (status === 'Confirmé') return 'is-confirmed';
  if (status === 'Annulé') return 'is-cancelled';
  if (status === 'Terminé') return 'is-completed';
  return 'is-pending';
}

// Fonction simple : total des encaissements pour un mois précis
function revenusDuMois(invoices, year, month) {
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

function obtenirPeriode(period, date) {
  if (period === 'day') {
    const start = new Date(date.getFullYear(), date.getMonth(), date.getDate());
    return { start, end: new Date(start.getFullYear(), start.getMonth(), start.getDate() + 1) };
  }

  if (period === 'week') {
    const start = debutDeSemaine(date);
    return { start, end: ajouterJours(start, 7) };
  }

  if (period === 'year') {
    const start = new Date(date.getFullYear(), 0, 1);
    return { start, end: new Date(date.getFullYear() + 1, 0, 1) };
  }

  const start = new Date(date.getFullYear(), date.getMonth(), 1);
  return { start, end: new Date(date.getFullYear(), date.getMonth() + 1, 1) };
}

function obtenirPeriodePrecedente(period, date) {
  if (period === 'day') {
    const end = obtenirPeriode(period, date).start;
    return { start: ajouterJours(end, -1), end };
  }

  if (period === 'week') {
    const end = obtenirPeriode(period, date).start;
    return { start: ajouterJours(end, -7), end };
  }

  if (period === 'year') {
    const end = obtenirPeriode(period, date).start;
    return { start: new Date(end.getFullYear() - 1, 0, 1), end };
  }

  const end = obtenirPeriode(period, date).start;
  return { start: new Date(end.getFullYear(), end.getMonth() - 1, 1), end };
}

function creerIntervallesPeriode(period, date, t, locale) {
  const { start, end } = obtenirPeriode(period, date);
  if (period === 'day') {
    return [{ start, end, label: t('dash.overview.today') }];
  }

  if (period === 'week') {
    return Array.from({ length: 7 }, (_, index) => {
      const bucketStart = ajouterJours(start, index);
      return {
        start: bucketStart,
        end: ajouterJours(bucketStart, 1),
        label: bucketStart.toLocaleDateString(locale, { weekday: 'short' }),
      };
    });
  }

  if (period === 'year') {
    return Array.from({ length: 12 }, (_, month) => {
      const bucketStart = new Date(start.getFullYear(), month, 1);
      return {
        start: bucketStart,
        end: new Date(start.getFullYear(), month + 1, 1),
        label: bucketStart.toLocaleDateString(locale, { month: 'short' }),
      };
    });
  }

  const dayCount = new Date(start.getFullYear(), start.getMonth() + 1, 0).getDate();
  return Array.from({ length: Math.ceil(dayCount / 7) }, (_, index) => {
    const firstDay = index * 7 + 1;
    const bucketStart = new Date(start.getFullYear(), start.getMonth(), firstDay);
    const bucketEnd = new Date(start.getFullYear(), start.getMonth(), Math.min(firstDay + 7, dayCount + 1));
    return {
      start: bucketStart,
      end: bucketEnd,
      label: `${firstDay}–${Math.min(firstDay + 6, dayCount)}`,
    };
  });
}

function calculerTotauxPeriode(items, buckets, getDate, getValue = () => 1) {
  return buckets.map((bucket) => items.reduce((total, item) => {
    const date = getDate(item);
    if (!Number.isNaN(date.getTime()) && date >= bucket.start && date < bucket.end) {
      return total + getValue(item);
    }
    return total;
  }, 0));
}

function revenusDePeriode(invoices, range) {
  return invoices.reduce((total, invoice) => (
    total + (invoice.payments || []).reduce((invoiceTotal, payment) => {
      const paymentDate = new Date(payment.date);
      return !Number.isNaN(paymentDate.getTime()) && paymentDate >= range.start && paymentDate < range.end
        ? invoiceTotal + payment.amount
        : invoiceTotal;
    }, 0)
  ), 0);
}

// Graphiques statistiques du tableau de bord
function DashboardCharts({ patients, appointments, currentDate, period, category }) {
  const { langue, t } = useLangue();
  const locale = obtenirLocale(langue);
  const buckets = creerIntervallesPeriode(period, currentDate, t, locale);
  const periodLabel = {
    day: t('dash.charts.periodDay'),
    week: t('dash.charts.periodWeek'),
    month: t('dash.charts.periodMonth'),
    year: t('dash.charts.periodYear'),
  }[period];
  const periodRange = obtenirPeriode(period, currentDate);
  const periodAppointments = appointments.filter((appointment) => {
    const appointmentDate = new Date(`${appointment.date}T00:00:00`);
    const matchesPeriod = !Number.isNaN(appointmentDate.getTime())
      && appointmentDate >= periodRange.start
      && appointmentDate < periodRange.end;
    const matchesCategory = category === 'all' || appointment.reason.trim() === category;
    return matchesPeriod && matchesCategory;
  });

  // 1. Compter les motifs des rendez-vous sur la période sélectionnée
  const reasonCounts = {};
  for (const app of periodAppointments) {
    if (app.status !== 'Annulé') {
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
    { label: t('dash.charts.statusConfirmed'), value: periodAppointments.filter((a) => a.status === 'Confirmé').length, className: 'donut-confirmed', legendClass: 'legend-green' },
    { label: t('dash.charts.statusPending'), value: periodAppointments.filter((a) => a.status === 'En attente').length, className: 'donut-pending', legendClass: 'legend-orange' },
    { label: t('dash.charts.statusCompleted'), value: periodAppointments.filter((a) => a.status === 'Terminé').length, className: 'donut-completed', legendClass: 'legend-cyan' },
    { label: t('dash.charts.statusCancelled'), value: periodAppointments.filter((a) => a.status === 'Annulé').length, className: 'donut-cancelled', legendClass: 'legend-muted' },
  ];

  const appointmentTotal = periodAppointments.length;
  const donutCircumference = 2 * Math.PI * 52;
  let donutOffset = 0;
  const donutSegments = statusList.map((status) => {
    const length = appointmentTotal ? (status.value / appointmentTotal) * donutCircumference : 0;
    const segment = { ...status, length, offset: -donutOffset };
    donutOffset += length;
    return segment;
  });

  // 3. Rendez-vous et nouveaux patients regroupés selon la période
  const appointmentCounts = calculerTotauxPeriode(
    periodAppointments,
    buckets,
    (appointment) => new Date(`${appointment.date}T00:00:00`)
  );
  const patientCounts = calculerTotauxPeriode(
    patients,
    buckets,
    (patient) => new Date(patient.createdAt)
  );
  const maxDailyCount = Math.max(5, ...appointmentCounts);
  const barLabels = [maxDailyCount, Math.round((maxDailyCount * 2) / 3), Math.round(maxDailyCount / 3), 0];
  const maxPatientCount = Math.max(3, ...patientCounts);
  const chartPoints = buckets.map((bucket, index) => ({
    ...bucket,
    count: patientCounts[index],
    x: buckets.length === 1 ? 180 : 42 + (index * 288) / (buckets.length - 1),
    y: 145 - (patientCounts[index] / maxPatientCount) * 110,
  }));
  const areaPoints = chartPoints.map((p) => `${p.x},${p.y}`).join(' ');
  const areaPath = `M ${chartPoints.map((p) => `${p.x} ${p.y}`).join(' L ')} L ${chartPoints[chartPoints.length - 1].x} 145 L ${chartPoints[0].x} 145 Z`;
  const areaLabels = [maxPatientCount, Math.round((maxPatientCount * 2) / 3), Math.round(maxPatientCount / 3), 0];
  const appointmentBars = buckets.map((bucket, index) => ({
    ...bucket,
    count: appointmentCounts[index],
    width: Math.min(29, 288 / Math.max(1, buckets.length - 1) * 0.62),
    center: buckets.length === 1 ? 180 : 42 + (index * 288) / (buckets.length - 1),
  }));

  return (
    <section className="dashboard-chart-grid" aria-label={t('dash.charts.ariaLabel')}>
      <article className="dashboard-panel dashboard-chart-panel">
        <div className="dashboard-panel-heading">
          <div><h2>{t('dash.charts.reasonsTitle')}</h2><p>{t('dash.charts.reasonsSubtitle')} · {periodLabel}</p></div>
        </div>
        <div className="pie-chart-content">
          <div className={`pie-chart ${reasonTotal ? '' : 'pie-chart-empty'}`} style={{ background: pieBackground }} role="img" aria-label={t('dash.charts.reasonsAria')}>
            {!reasonTotal && <span>0</span>}
          </div>
          <div className="dashboard-chart-legend">
            {reasonSegments.map((segment) => (
              <span key={segment.label}>
                <i className="chart-legend-dot" style={{ backgroundColor: segment.color }}></i>
                {t(segment.label)} <strong>{segment.percentage} %</strong>
              </span>
            ))}
            {!reasonTotal && <span className="chart-empty-note">{t('dash.charts.noAppointments')}</span>}
          </div>
        </div>
      </article>

      <article className="dashboard-panel dashboard-chart-panel">
        <div className="dashboard-panel-heading">
          <div><h2>{t('dash.charts.statusTitle')}</h2><p>{t('dash.charts.distribution')} · {periodLabel}</p></div>
        </div>
        <div className="donut-chart-content">
          <svg className="donut-chart" viewBox="0 0 140 140" role="img" aria-label={t('dash.charts.statusTitle')}>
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
            <text className="donut-caption" x="70" y="84" textAnchor="middle">{t('dash.charts.appointmentsWord')}</text>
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
          <div><h2>{t('dash.charts.appointmentsByPeriodTitle')}</h2><p>{t('dash.charts.consultationsVolume')} · {periodLabel}</p></div>
        </div>
        <div className="dashboard-bar-chart" role="img" aria-label={`${t('dash.charts.appointmentsWord')} ${periodLabel}`}>
          <svg viewBox="0 0 360 170" preserveAspectRatio="none" aria-hidden="true">
            <line className="chart-grid-line" x1="28" y1="25" x2="355" y2="25" />
            <line className="chart-grid-line" x1="28" y1="65" x2="355" y2="65" />
            <line className="chart-grid-line" x1="28" y1="105" x2="355" y2="105" />
            <line className="chart-grid-line" x1="28" y1="145" x2="355" y2="145" />
            {barLabels.map((label, index) => <text className="bar-axis-label" x="0" y={29 + index * 40} key={`${label}-${index}`}>{label}</text>)}
            {appointmentBars.map(({ label, count, center, width }) => {
              const height = (count / maxDailyCount) * 120;
              return (
                <g key={label}>
                  <rect className="bar-chart-bar" x={center - width / 2} y={145 - height} width={width} height={height} rx="5" />
                  <text className="bar-value-label" x={center} y={139 - height} textAnchor="middle">{count}</text>
                  <text className="bar-day-label" x={center} y="164" textAnchor="middle">{label}</text>
                </g>
              );
            })}
          </svg>
        </div>
      </article>

      <article className="dashboard-panel dashboard-chart-panel">
        <div className="dashboard-panel-heading">
          <div><h2>{t('dash.overview.newPatients')}</h2><p>{t('dash.charts.registrations')} · {periodLabel}</p></div>
        </div>
        <div className="dashboard-area-chart" role="img" aria-label={t('dash.charts.newPatientsAria')}>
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
            {chartPoints.map(({ label, count, x, y }) => (
              <g key={label}>
                <circle className="area-chart-point" cx={x} cy={y} r="4" />
                <text className="bar-day-label" x={x} y="164" textAnchor="middle">{label}</text>
                <title>{label}: {count} {t('dash.charts.newPatientsSuffix')}</title>
              </g>
            ))}
          </svg>
        </div>
      </article>
    </section>
  );
}

// Vue générale du Dashboard (statistiques, revenus, rendez-vous du jour, graphiques, patients récents)
function DashboardOverview({ patients, appointments, invoices, inventoryAlertCount, naviguerVers }) {
  const { langue, t } = useLangue();
  const locale = obtenirLocale(langue);
  const [today] = useState(() => new Date());
  const period = 'month';
  const [category, definirCategorie] = useState('all');
  const todayKey = formaterCleDate(today);
  const todayLabel = today.toLocaleDateString(locale, { weekday: 'long', day: 'numeric', month: 'long' });
  const periodRange = obtenirPeriode(period, today);
  const previousPeriodRange = obtenirPeriodePrecedente(period, today);
  const periodBuckets = creerIntervallesPeriode(period, today, t, locale);
  const periodLabel = t('dash.overview.thisMonth');
  const appointmentCategories = [...new Set(
    appointments.map((appointment) => appointment.reason.trim()).filter(Boolean)
  )].sort((first, second) => first.localeCompare(second, locale));
  const selectedCategory = appointmentCategories.includes(category) ? category : 'all';

  const todayAppointments = appointments
    .filter((a) => a.date === todayKey)
    .sort((a, b) => a.start.localeCompare(b.start));

  const completedToday = todayAppointments.filter((a) => a.status === 'Terminé').length;
  const newPatientsCount = patients.filter((p) => p.status === 'Nouveau').length;

  // Revenus de la période sélectionnée et de la période précédente
  const currentMonthRevenue = revenusDuMois(invoices, today.getFullYear(), today.getMonth());
  const prevMonthDate = new Date(today.getFullYear(), today.getMonth() - 1, 1);
  const prevMonthRevenue = revenusDuMois(invoices, prevMonthDate.getFullYear(), prevMonthDate.getMonth());

  let monthlyRevenueTrend = t('dash.overview.noRevenueThisMonth');
  if (prevMonthRevenue > 0) {
    const diffPercent = ((currentMonthRevenue - prevMonthRevenue) / prevMonthRevenue) * 100;
    const sign = diffPercent > 0 ? '+' : '';
    monthlyRevenueTrend = `${sign}${diffPercent.toFixed(1)} % ${t('dash.overview.vsLastMonth')}`;
  } else if (currentMonthRevenue > 0) {
    monthlyRevenueTrend = t('dash.overview.newThisMonth');
  }
  const monthlyRevenueTrendIcon = currentMonthRevenue >= prevMonthRevenue ? 'bi-arrow-up-right' : 'bi-arrow-down-right';

  const selectedPeriodRevenue = revenusDePeriode(invoices, periodRange);
  const previousPeriodRevenue = revenusDePeriode(invoices, previousPeriodRange);
  let revenueTrend = t('dash.overview.noRevenueThisPeriod');
  if (previousPeriodRevenue > 0) {
    const diffPercent = ((selectedPeriodRevenue - previousPeriodRevenue) / previousPeriodRevenue) * 100;
    const sign = diffPercent > 0 ? '+' : '';
    revenueTrend = `${sign}${diffPercent.toFixed(1)} % ${t('dash.overview.vsPreviousPeriod')}`;
  } else if (selectedPeriodRevenue > 0) {
    revenueTrend = t('dash.overview.newThisPeriod');
  }

  const payments = invoices.flatMap((invoice) => invoice.payments || []);
  const revenueAmounts = calculerTotauxPeriode(payments, periodBuckets, (payment) => new Date(payment.date), (payment) => payment.amount);
  const revenueBuckets = periodBuckets.map((bucket, index) => ({
    ...bucket,
    amount: revenueAmounts[index],
  }));
  const maxRevenue = Math.max(0, ...revenueAmounts);

  const revenueScale = maxRevenue || 1;
  const pointList = revenueBuckets.map((bucket, index) => {
    const x = revenueBuckets.length === 1 ? 168 : (index * 336) / (revenueBuckets.length - 1);
    const y = maxRevenue ? 80 - (bucket.amount / revenueScale) * 60 : 80;
    return `${x},${y}`;
  });
  const revenuePoints = pointList.join(' ');
  const revenueAreaPath = `M ${pointList.join(' L ')} L 336 100 L 0 100 Z`;

  const yLabels = maxRevenue
    ? [Math.round(maxRevenue), Math.round((maxRevenue * 2) / 3), Math.round(maxRevenue / 3), 0]
    : [0, 0, 0, 0];

  return (
    <>
      <section className="dashboard-stats" aria-label={t('dash.overview.statsAria')}>
        <article className="dashboard-stat-card">
          <div className="dashboard-stat-icon patients-icon"><i className="bi bi-people" aria-hidden="true"></i></div>
          <span className="dashboard-stat-label">{t('dash.overview.totalPatients')}</span>
          <strong>{patients.length}</strong>
          <span className="dashboard-stat-note">{t('dash.overview.registeredPatients')}</span>
        </article>
        <article className="dashboard-stat-card">
          <div className="dashboard-stat-icon appointments-icon"><i className="bi bi-calendar2-check" aria-hidden="true"></i></div>
          <span className="dashboard-stat-label">{t('dash.overview.appointmentsToday')}</span>
          <strong>{todayAppointments.length}</strong>
          <span className="dashboard-stat-note">{todayAppointments.length} {t('dash.overview.scheduledAppointments')}</span>
        </article>
        <article className="dashboard-stat-card">
          <div className="dashboard-stat-icon revenue-icon"><i className="bi bi-cash-coin" aria-hidden="true"></i></div>
          <span className="dashboard-stat-label">{t('dash.overview.revenueThisMonth')}</span>
          <strong>{formaterMontant(currentMonthRevenue)}</strong>
          <span className="dashboard-stat-note"><i className={`bi ${monthlyRevenueTrendIcon}`} aria-hidden="true"></i> {monthlyRevenueTrend}</span>
        </article>
        <article className="dashboard-stat-card">
          <div className="dashboard-stat-icon new-patients-icon"><i className="bi bi-person-plus" aria-hidden="true"></i></div>
          <span className="dashboard-stat-label">{t('dash.overview.newPatients')}</span>
          <strong>{newPatientsCount}</strong>
          <span className="dashboard-stat-note">{t('dash.overview.toFollow')}</span>
        </article>
        <article className="dashboard-stat-card">
          <div className="dashboard-stat-icon treatments-icon"><i className="bi bi-clipboard2-check" aria-hidden="true"></i></div>
          <span className="dashboard-stat-label">{t('dash.overview.treatmentsDone')}</span>
          <strong>{completedToday}</strong>
          <span className="dashboard-stat-note">{t('dash.overview.today')}</span>
        </article>
        <article className="dashboard-stat-card">
          <div className="dashboard-stat-icon stock-alert-icon"><i className="bi bi-exclamation-triangle" aria-hidden="true"></i></div>
          <span className="dashboard-stat-label">{t('dash.overview.stockAlerts')}</span>
          <strong>{inventoryAlertCount}</strong>
          <span className="dashboard-stat-note">{t('dash.overview.restockProducts')}</span>
        </article>
      </section>

      <section className="dashboard-filter-toolbar" aria-label={t('dash.overview.filtersAria')}>
        <label className="dashboard-filter-control">
          <span>{t('dash.overview.categoryLabel')}</span>
          <select value={selectedCategory} onChange={(event) => definirCategorie(event.target.value)}>
            <option value="all">{t('dash.overview.allCategories')}</option>
            {appointmentCategories.map((appointmentCategory) => (
              <option key={appointmentCategory} value={appointmentCategory}>{t(appointmentCategory)}</option>
            ))}
          </select>
        </label>
      </section>

      <section className="dashboard-overview-grid">
        <article className="dashboard-panel revenue-panel">
          <div className="dashboard-panel-heading">
            <div>
              <h2>{t('dash.overview.clinicRevenue')}</h2>
              <p>{t('dash.overview.invoicePayments')} · {t('dash.charts.periodMonth')}</p>
            </div>
            <span className="dashboard-period">{periodLabel}</span>
          </div>
          <div className="revenue-total">
            {formaterMontant(selectedPeriodRevenue)}
            <span className={selectedPeriodRevenue < previousPeriodRevenue ? 'is-negative' : ''}>{revenueTrend}</span>
          </div>
          <div className="revenue-chart" role="img" aria-label={`${t('dash.overview.revenueCurveAria')} · ${periodLabel}`}>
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
              {revenueBuckets.map((bucket, index) => <span key={`${bucket.label}-${index}`}>{bucket.label}</span>)}
            </div>
          </div>
        </article>

        <article className="dashboard-panel appointments-panel">
          <div className="dashboard-panel-heading">
            <div>
              <h2>{t('dash.overview.todaysAppointments')}</h2>
              <p className="dashboard-date-label">{todayLabel} · {todayAppointments.length} {t('dash.charts.appointmentsWord')}</p>
            </div>
            <button className="text-button" onClick={() => naviguerVers('appointments')}>
              {todayAppointments.length ? t('dash.overview.seeAll') : t('common.add')} <i className="bi bi-arrow-right" aria-hidden="true"></i>
            </button>
          </div>
          <div className="appointment-list">
            {todayAppointments.length === 0 && <p className="appointment-list-empty">{t('dash.overview.noAppointmentsToday')}</p>}
            {todayAppointments.slice(0, 4).map((appointment) => (
              <div className="appointment-row" key={appointment.id}>
                <time>{appointment.start}</time>
                <span className="appointment-avatar">{obtenirInitiales(appointment.patient)}</span>
                <div className="appointment-patient">
                  <strong>{appointment.patient}</strong>
                  <span>{t(appointment.reason)}</span>
                </div>
                <span className={`appointment-status ${classeStatutRendezVous(appointment.status)}`}>
                  {t(appointment.status)}
                </span>
              </div>
            ))}
          </div>
        </article>
      </section>

      <DashboardCharts
        patients={patients}
        appointments={appointments}
        currentDate={today}
        period={period}
        category={selectedCategory}
      />

      <section className="dashboard-panel recent-patients-panel">
        <div className="dashboard-panel-heading">
          <div>
            <h2>{t('dash.overview.recentPatients')}</h2>
            <p>{t('dash.overview.recentPatientsSubtitle')}</p>
          </div>
          <button className="text-button" onClick={() => naviguerVers('patients')}>
            {t('dash.overview.viewAllPatients')} <i className="bi bi-arrow-right" aria-hidden="true"></i>
          </button>
        </div>
        <PatientList patients={patients} />
      </section>
    </>
  );
}

export default DashboardOverview;
