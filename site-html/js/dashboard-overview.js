'use strict';

// Vue générale du tableau de bord : KPIs, revenus, rendez-vous du jour et 4 graphiques SVG/Conic
(function () {
  const { t, getLocale } = window.DentaI18n;
  const { escapeHtml, ajouterJours, formaterMontant, formaterCleDate, obtenirInitiales, debutDeSemaine } = window.DentaUtils;

  const chartColors = ['#08a9d2', '#8870d8', '#36a887', '#edae45', '#aab4c0'];

  const ui = {
    period: 'month',
    category: 'all',
  };

  function classeStatutRendezVous(status) {
    if (status === 'Confirmé') return 'is-confirmed';
    if (status === 'Annulé') return 'is-cancelled';
    if (status === 'Terminé') return 'is-completed';
    return 'is-pending';
  }

  function revenusDuMois(invoices, year, month) {
    let total = 0;
    for (let i = 0; i < invoices.length; i++) {
      const payments = invoices[i].payments || [];
      for (let j = 0; j < payments.length; j++) {
        const paymentDate = new Date(payments[j].date);
        if (paymentDate.getFullYear() === year && paymentDate.getMonth() === month) {
          total += Number(payments[j].amount) || 0;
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
    const end = obtenirPeriode(period, date).start;
    if (period === 'day') return { start: ajouterJours(end, -1), end };
    if (period === 'week') return { start: ajouterJours(end, -7), end };
    if (period === 'year') return { start: new Date(end.getFullYear() - 1, 0, 1), end };
    return { start: new Date(end.getFullYear(), end.getMonth() - 1, 1), end };
  }

  function creerIntervallesPeriode(period, date, locale) {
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
    return buckets.map((bucket) =>
      items.reduce((total, item) => {
        const date = getDate(item);
        if (!Number.isNaN(date.getTime()) && date >= bucket.start && date < bucket.end) {
          return total + getValue(item);
        }
        return total;
      }, 0)
    );
  }

  function revenusDePeriode(invoices, range) {
    return invoices.reduce(
      (total, invoice) =>
        total +
        (invoice.payments || []).reduce((invoiceTotal, payment) => {
          const paymentDate = new Date(payment.date);
          return !Number.isNaN(paymentDate.getTime()) && paymentDate >= range.start && paymentDate < range.end
            ? invoiceTotal + (Number(payment.amount) || 0)
            : invoiceTotal;
        }, 0),
      0
    );
  }

  function renderCharts(patients, appointments, today, period, locale) {
    const buckets = creerIntervallesPeriode(period, today, locale);
    const periodLabelMap = {
      day: t('dash.charts.periodDay'),
      week: t('dash.charts.periodWeek'),
      month: t('dash.charts.periodMonth'),
      year: t('dash.charts.periodYear'),
    };
    const periodLabel = periodLabelMap[period] || t('dash.charts.periodMonth');
    const periodRange = obtenirPeriode(period, today);
    const periodAppointments = appointments.filter((appointment) => {
      const appointmentDate = new Date(`${appointment.date}T00:00:00`);
      const matchesDate = !Number.isNaN(appointmentDate.getTime()) && appointmentDate >= periodRange.start && appointmentDate < periodRange.end;
      const matchesCat = ui.category === 'all' || appointment.status === ui.category;
      return matchesDate && matchesCat;
    });

    const reasonCounts = {};
    for (const app of periodAppointments) {
      if (app.status !== 'Annulé') {
        reasonCounts[app.reason] = (reasonCounts[app.reason] || 0) + 1;
      }
    }
    const reasonEntries = Object.keys(reasonCounts)
      .map((label) => ({ label, count: reasonCounts[label] }))
      .sort((a, b) => b.count - a.count);
    const reasonTotal = reasonEntries.reduce((sum, item) => sum + item.count, 0);

    let runningPercent = 0;
    const reasonSegments = reasonEntries.slice(0, 4).map((item, index) => {
      const percentage = reasonTotal ? Math.round((item.count / reasonTotal) * 100) : 0;
      const start = runningPercent;
      const end = runningPercent + (reasonTotal ? (item.count / reasonTotal) * 100 : 0);
      runningPercent = end;
      return {
        label: item.label,
        color: chartColors[index % chartColors.length],
        percentage,
        start,
        end,
      };
    });
    const pieBackground = reasonTotal
      ? `conic-gradient(${reasonSegments.map((s) => `${s.color} ${s.start}% ${s.end}%`).join(', ')})`
      : '#edf1f5';

    const statusList = [
      { label: t('dash.charts.statusConfirmed'), value: periodAppointments.filter((a) => a.status === 'Confirmé').length, className: 'donut-confirmed', legendClass: 'legend-green' },
      { label: t('dash.charts.statusPending'), value: periodAppointments.filter((a) => a.status === 'En attente').length, className: 'donut-pending', legendClass: 'legend-orange' },
      { label: t('dash.charts.statusCompleted'), value: periodAppointments.filter((a) => a.status === 'Terminé').length, className: 'donut-completed', legendClass: 'legend-cyan' },
      { label: t('dash.charts.statusCancelled'), value: periodAppointments.filter((a) => a.status === 'Annulé').length, className: 'donut-cancelled', legendClass: 'legend-muted' },
    ];
    const appointmentTotal = periodAppointments.length;
    const donutCircumference = 2 * Math.PI * 52;
    let donutOffset = 0;
    const donutSegmentsHtml = statusList
      .map((status) => {
        const length = appointmentTotal ? (status.value / appointmentTotal) * donutCircumference : 0;
        const offset = -donutOffset;
        donutOffset += length;
        return `<circle class="donut-segment ${status.className}" cx="70" cy="70" r="52" style="stroke-dasharray: ${length} ${donutCircumference}; stroke-dashoffset: ${offset};" />`;
      })
      .join('');

    const appointmentCounts = calculerTotauxPeriode(periodAppointments, buckets, (a) => new Date(`${a.date}T00:00:00`));
    const patientCounts = calculerTotauxPeriode(patients, buckets, (p) => new Date(p.createdAt));

    const maxDailyCount = Math.max(5, ...appointmentCounts);
    const barLabels = [maxDailyCount, Math.round((maxDailyCount * 2) / 3), Math.round(maxDailyCount / 3), 0];
    const appointmentBarsHtml = buckets
      .map((bucket, index) => {
        const count = appointmentCounts[index];
        const width = Math.min(29, (288 / Math.max(1, buckets.length - 1)) * 0.62);
        const center = buckets.length === 1 ? 180 : 42 + (index * 288) / (buckets.length - 1);
        const height = (count / maxDailyCount) * 120;
        return `
          <g>
            <rect class="bar-chart-bar" x="${center - width / 2}" y="${145 - height}" width="${width}" height="${height}" rx="5" />
            <text class="bar-value-label" x="${center}" y="${139 - height}" text-anchor="middle">${count}</text>
            <text class="bar-day-label" x="${center}" y="164" text-anchor="middle">${escapeHtml(bucket.label)}</text>
          </g>
        `;
      })
      .join('');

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

    return `
      <section class="dashboard-chart-grid" aria-label="${escapeHtml(t('dash.charts.ariaLabel'))}">
        <article class="dashboard-panel dashboard-chart-panel">
          <div class="dashboard-panel-heading">
            <div><h2>${escapeHtml(t('dash.charts.reasonsTitle'))}</h2><p>${escapeHtml(t('dash.charts.reasonsSubtitle'))} · ${escapeHtml(periodLabel)}</p></div>
          </div>
          <div class="pie-chart-content">
            <div class="pie-chart ${reasonTotal ? '' : 'pie-chart-empty'}" style="background: ${pieBackground}" role="img" aria-label="${escapeHtml(t('dash.charts.reasonsAria'))}">
              ${!reasonTotal ? '<span>0</span>' : ''}
            </div>
            <div class="dashboard-chart-legend">
              ${reasonSegments
                .map(
                  (segment) => `
                <span>
                  <i class="chart-legend-dot" style="background-color: ${segment.color};"></i>
                  ${escapeHtml(t(segment.label))} <strong>${segment.percentage} %</strong>
                </span>
              `
                )
                .join('')}
              ${!reasonTotal ? `<span class="chart-empty-note">${escapeHtml(t('dash.charts.noAppointments'))}</span>` : ''}
            </div>
          </div>
        </article>

        <article class="dashboard-panel dashboard-chart-panel">
          <div class="dashboard-panel-heading">
            <div><h2>${escapeHtml(t('dash.charts.statusTitle'))}</h2><p>${escapeHtml(t('dash.charts.distribution'))} · ${escapeHtml(periodLabel)}</p></div>
          </div>
          <div class="donut-chart-content">
            <svg class="donut-chart" viewBox="0 0 140 140" role="img" aria-label="${escapeHtml(t('dash.charts.statusTitle'))}">
              <circle class="donut-track" cx="70" cy="70" r="52" />
              ${donutSegmentsHtml}
              <text class="donut-total" x="70" y="67" text-anchor="middle">${appointmentTotal}</text>
              <text class="donut-caption" x="70" y="84" text-anchor="middle">${escapeHtml(t('dash.charts.appointmentsWord'))}</text>
            </svg>
            <div class="dashboard-chart-legend">
              ${statusList
                .map(
                  (status) => `<span><i class="chart-legend-dot ${status.legendClass}"></i>${escapeHtml(status.label)} <strong>${status.value}</strong></span>`
                )
                .join('')}
            </div>
          </div>
        </article>

        <article class="dashboard-panel dashboard-chart-panel">
          <div class="dashboard-panel-heading">
            <div><h2>${escapeHtml(t('dash.charts.appointmentsByPeriodTitle'))}</h2><p>${escapeHtml(t('dash.charts.consultationsVolume'))} · ${escapeHtml(periodLabel)}</p></div>
          </div>
          <div class="dashboard-bar-chart" role="img" aria-label="${escapeHtml(t('dash.charts.appointmentsWord'))} ${escapeHtml(periodLabel)}">
            <svg viewBox="0 0 360 170" preserveAspectRatio="none" aria-hidden="true">
              <line class="chart-grid-line" x1="28" y1="25" x2="355" y2="25" />
              <line class="chart-grid-line" x1="28" y1="65" x2="355" y2="65" />
              <line class="chart-grid-line" x1="28" y1="105" x2="355" y2="105" />
              <line class="chart-grid-line" x1="28" y1="145" x2="355" y2="145" />
              ${barLabels.map((label, index) => `<text class="bar-axis-label" x="0" y="${29 + index * 40}">${label}</text>`).join('')}
              ${appointmentBarsHtml}
            </svg>
          </div>
        </article>

        <article class="dashboard-panel dashboard-chart-panel">
          <div class="dashboard-panel-heading">
            <div><h2>${escapeHtml(t('dash.overview.newPatients'))}</h2><p>${escapeHtml(t('dash.charts.registrations'))} · ${escapeHtml(periodLabel)}</p></div>
          </div>
          <div class="dashboard-area-chart" role="img" aria-label="${escapeHtml(t('dash.charts.newPatientsAria'))}">
            <svg viewBox="0 0 360 170" preserveAspectRatio="none" aria-hidden="true">
              <defs>
                <linearGradient id="patientAreaFill" x1="0" x2="0" y1="0" y2="1">
                  <stop offset="0%" stop-color="#8870d8" stop-opacity=".28" />
                  <stop offset="100%" stop-color="#8870d8" stop-opacity=".02" />
                </linearGradient>
              </defs>
              <line class="chart-grid-line" x1="27" y1="25" x2="355" y2="25" />
              <line class="chart-grid-line" x1="27" y1="65" x2="355" y2="65" />
              <line class="chart-grid-line" x1="27" y1="105" x2="355" y2="105" />
              <line class="chart-grid-line" x1="27" y1="145" x2="355" y2="145" />
              ${areaLabels.map((label, index) => `<text class="bar-axis-label" x="0" y="${29 + index * 40}">${label}</text>`).join('')}
              <path class="area-chart-fill" d="${areaPath}" />
              <polyline class="area-chart-line" points="${areaPoints}" />
              ${chartPoints
                .map(
                  (pt) => `
                <g>
                  <circle class="area-chart-point" cx="${pt.x}" cy="${pt.y}" r="4" />
                  <text class="bar-day-label" x="${pt.x}" y="164" text-anchor="middle">${escapeHtml(pt.label)}</text>
                  <title>${escapeHtml(pt.label)}: ${pt.count} ${escapeHtml(t('dash.charts.newPatientsSuffix'))}</title>
                </g>
              `
                )
                .join('')}
            </svg>
          </div>
        </article>
      </section>
    `;
  }

  window.DashboardOverview = {
    render(container, state, actions) {
      const { patients, appointments, invoices } = state;
      const inventoryAlertCount = state.inventory.filter((item) => item.quantity <= item.minimum).length;
      const locale = getLocale();
      const today = new Date();
      const period = ui.period;
      const todayKey = formaterCleDate(today);
      const todayLabel = today.toLocaleDateString(locale, { weekday: 'long', day: 'numeric', month: 'long' });
      const periodRange = obtenirPeriode(period, today);
      const previousPeriodRange = obtenirPeriodePrecedente(period, today);
      const periodBuckets = creerIntervallesPeriode(period, today, locale);
      const periodLabelMap = {
        day: t('dash.charts.periodDay'),
        week: t('dash.charts.periodWeek'),
        month: t('dash.overview.thisMonth'),
        year: t('dash.charts.periodYear'),
      };
      const periodLabel = periodLabelMap[period] || t('dash.overview.thisMonth');

      const todayAppointments = appointments
        .filter((a) => a.date === todayKey)
        .sort((a, b) => a.start.localeCompare(b.start));

      const completedToday = todayAppointments.filter((a) => a.status === 'Terminé').length;
      const newPatientsCount = patients.filter((p) => p.status === 'Nouveau').length;

      const currentMonthRevenue = revenusDuMois(invoices, today.getFullYear(), today.getMonth());
      const prevMonthDate = new Date(today.getFullYear(), today.getMonth() - 1, 1);
      const prevMonthRevenue = revenusDuMois(invoices, prevMonthDate.getFullYear(), prevMonthDate.getMonth());

      let monthlyRevenueTrend = t('dash.overview.noRevenueThisMonth');
      if (prevMonthRevenue > 0) {
        const diffPercent = ((currentMonthRevenue - prevMonthRevenue) / prevMonthRevenue) * 100;
        monthlyRevenueTrend = `${diffPercent > 0 ? '+' : ''}${diffPercent.toFixed(1)} % ${t('dash.overview.vsLastMonth')}`;
      } else if (currentMonthRevenue > 0) {
        monthlyRevenueTrend = t('dash.overview.newThisMonth');
      }
      const monthlyRevenueTrendIcon = currentMonthRevenue >= prevMonthRevenue ? 'bi-arrow-up-right' : 'bi-arrow-down-right';

      const selectedPeriodRevenue = revenusDePeriode(invoices, periodRange);
      const previousPeriodRevenue = revenusDePeriode(invoices, previousPeriodRange);
      let revenueTrend = t('dash.overview.noRevenueThisPeriod');
      if (previousPeriodRevenue > 0) {
        const diffPercent = ((selectedPeriodRevenue - previousPeriodRevenue) / previousPeriodRevenue) * 100;
        revenueTrend = `${diffPercent > 0 ? '+' : ''}${diffPercent.toFixed(1)} % ${t('dash.overview.vsPreviousPeriod')}`;
      } else if (selectedPeriodRevenue > 0) {
        revenueTrend = t('dash.overview.newThisPeriod');
      }

      const payments = invoices.flatMap((invoice) => invoice.payments || []);
      const revenueAmounts = calculerTotauxPeriode(payments, periodBuckets, (p) => new Date(p.date), (p) => Number(p.amount) || 0);
      const revenueBuckets = periodBuckets.map((bucket, index) => ({ ...bucket, amount: revenueAmounts[index] }));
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

      const filteredTodayAppointments = todayAppointments.filter(
        (a) => ui.category === 'all' || a.status === ui.category
      );

      container.innerHTML = `
        <div class="dashboard-panel" style="margin-bottom: 18px; padding: 14px 18px;">
          <div class="entity-list-filters" style="margin-bottom: 0; justify-content: space-between; align-items: center;">
            <div style="display: flex; gap: 12px; flex-wrap: wrap; align-items: center;">
              <label>${escapeHtml(t('dash.overview.periodLabel') === 'dash.overview.periodLabel' ? 'Période' : t('dash.overview.periodLabel'))}
                <select id="overview-period-filter">
                  <option value="day" ${ui.period === 'day' ? 'selected' : ''}>${escapeHtml(t('dash.charts.periodDay'))}</option>
                  <option value="week" ${ui.period === 'week' ? 'selected' : ''}>${escapeHtml(t('dash.charts.periodWeek'))}</option>
                  <option value="month" ${ui.period === 'month' ? 'selected' : ''}>${escapeHtml(t('dash.charts.periodMonth'))}</option>
                  <option value="year" ${ui.period === 'year' ? 'selected' : ''}>${escapeHtml(t('dash.charts.periodYear'))}</option>
                </select>
              </label>
              <label>${escapeHtml(t('common.status'))}
                <select id="overview-category-filter">
                  <option value="all" ${ui.category === 'all' ? 'selected' : ''}>${escapeHtml(t('dash.patients.allStatuses'))}</option>
                  <option value="Confirmé" ${ui.category === 'Confirmé' ? 'selected' : ''}>${escapeHtml(t('dash.charts.statusConfirmed'))}</option>
                  <option value="En attente" ${ui.category === 'En attente' ? 'selected' : ''}>${escapeHtml(t('dash.charts.statusPending'))}</option>
                  <option value="Terminé" ${ui.category === 'Terminé' ? 'selected' : ''}>${escapeHtml(t('dash.charts.statusCompleted'))}</option>
                  <option value="Annulé" ${ui.category === 'Annulé' ? 'selected' : ''}>${escapeHtml(t('dash.charts.statusCancelled'))}</option>
                </select>
              </label>
            </div>
            <span class="dashboard-period">${escapeHtml(periodLabel)}</span>
          </div>
        </div>

        <section class="dashboard-stats" aria-label="${escapeHtml(t('dash.overview.statsAria'))}">
          <article class="dashboard-stat-card">
            <div class="dashboard-stat-icon patients-icon"><i class="bi bi-people" aria-hidden="true"></i></div>
            <span class="dashboard-stat-label">${escapeHtml(t('dash.overview.totalPatients'))}</span>
            <strong>${patients.length}</strong>
            <span class="dashboard-stat-note">${escapeHtml(t('dash.overview.registeredPatients'))}</span>
          </article>
          <article class="dashboard-stat-card">
            <div class="dashboard-stat-icon appointments-icon"><i class="bi bi-calendar2-check" aria-hidden="true"></i></div>
            <span class="dashboard-stat-label">${escapeHtml(t('dash.overview.appointmentsToday'))}</span>
            <strong>${todayAppointments.length}</strong>
            <span class="dashboard-stat-note">${todayAppointments.length} ${escapeHtml(t('dash.overview.scheduledAppointments'))}</span>
          </article>
          <article class="dashboard-stat-card">
            <div class="dashboard-stat-icon revenue-icon"><i class="bi bi-cash-coin" aria-hidden="true"></i></div>
            <span class="dashboard-stat-label">${escapeHtml(t('dash.overview.revenueThisMonth'))}</span>
            <strong>${escapeHtml(formaterMontant(currentMonthRevenue))}</strong>
            <span class="dashboard-stat-note"><i class="bi ${monthlyRevenueTrendIcon}" aria-hidden="true"></i> ${escapeHtml(monthlyRevenueTrend)}</span>
          </article>
          <article class="dashboard-stat-card">
            <div class="dashboard-stat-icon new-patients-icon"><i class="bi bi-person-plus" aria-hidden="true"></i></div>
            <span class="dashboard-stat-label">${escapeHtml(t('dash.overview.newPatients'))}</span>
            <strong>${newPatientsCount}</strong>
            <span class="dashboard-stat-note">${escapeHtml(t('dash.overview.toFollow'))}</span>
          </article>
          <article class="dashboard-stat-card">
            <div class="dashboard-stat-icon treatments-icon"><i class="bi bi-clipboard2-check" aria-hidden="true"></i></div>
            <span class="dashboard-stat-label">${escapeHtml(t('dash.overview.treatmentsDone'))}</span>
            <strong>${completedToday}</strong>
            <span class="dashboard-stat-note">${escapeHtml(t('dash.overview.today'))}</span>
          </article>
          <article class="dashboard-stat-card">
            <div class="dashboard-stat-icon stock-alert-icon"><i class="bi bi-exclamation-triangle" aria-hidden="true"></i></div>
            <span class="dashboard-stat-label">${escapeHtml(t('dash.overview.stockAlerts'))}</span>
            <strong>${inventoryAlertCount}</strong>
            <span class="dashboard-stat-note">${escapeHtml(t('dash.overview.restockProducts'))}</span>
          </article>
        </section>

        <section class="dashboard-overview-grid">
          <article class="dashboard-panel revenue-panel">
            <div class="dashboard-panel-heading">
              <div>
                <h2>${escapeHtml(t('dash.overview.clinicRevenue'))}</h2>
                <p>${escapeHtml(t('dash.overview.invoicePayments'))} · ${escapeHtml(t('dash.charts.periodMonth'))}</p>
              </div>
              <span class="dashboard-period">${escapeHtml(periodLabel)}</span>
            </div>
            <div class="revenue-total">
              ${escapeHtml(formaterMontant(selectedPeriodRevenue))}
              <span class="${selectedPeriodRevenue < previousPeriodRevenue ? 'is-negative' : ''}">${escapeHtml(revenueTrend)}</span>
            </div>
            <div class="revenue-chart" role="img" aria-label="${escapeHtml(t('dash.overview.revenueCurveAria'))} · ${escapeHtml(periodLabel)}">
              <div class="chart-y-labels">${yLabels.map((l) => `<span>${l}</span>`).join('')}</div>
              <svg viewBox="0 0 336 100" preserveAspectRatio="none" aria-hidden="true">
                <polyline points="${revenuePoints}" fill="none" stroke="#00a9dc" stroke-width="3" vector-effect="non-scaling-stroke" />
                ${pointList
                  .map((pt) => {
                    const [cx, cy] = pt.split(',');
                    return `<circle cx="${cx}" cy="${cy}" r="3.5" fill="#fff" stroke="#00a9dc" stroke-width="2" vector-effect="non-scaling-stroke" />`;
                  })
                  .join('')}
              </svg>
              <div class="chart-x-labels">${revenueBuckets.map((b) => `<span>${escapeHtml(b.label)}</span>`).join('')}</div>
            </div>
          </article>

          <article class="dashboard-panel appointments-panel">
            <div class="dashboard-panel-heading">
              <div>
                <h2>${escapeHtml(t('dash.overview.todaysAppointments'))}</h2>
                <p class="dashboard-date-label">${escapeHtml(todayLabel)} · ${todayAppointments.length} ${escapeHtml(t('dash.charts.appointmentsWord'))}</p>
              </div>
              <button type="button" class="text-button" id="overview-goto-appointments">
                ${escapeHtml(todayAppointments.length ? t('dash.overview.seeAll') : t('common.add'))} <i class="bi bi-arrow-right" aria-hidden="true"></i>
              </button>
            </div>
            <div class="appointment-list">
              ${filteredTodayAppointments.length === 0 ? `<p class="appointment-list-empty">${escapeHtml(t('dash.overview.noAppointmentsToday'))}</p>` : ''}
              ${filteredTodayAppointments
                .slice(0, 4)
                .map(
                  (app) => `
                <div class="appointment-row">
                  <time>${escapeHtml(app.start)}</time>
                  <span class="appointment-avatar">${escapeHtml(obtenirInitiales(app.patient))}</span>
                  <div class="appointment-patient">
                    <strong>${escapeHtml(app.patient)}</strong>
                    <span>${escapeHtml(t(app.reason))}</span>
                  </div>
                  <span class="appointment-status ${classeStatutRendezVous(app.status)}">${escapeHtml(t(app.status))}</span>
                </div>
              `
                )
                .join('')}
            </div>
          </article>
        </section>

        ${renderCharts(patients, appointments, today, period, locale)}
      `;

      const gotoBtn = document.getElementById('overview-goto-appointments');
      if (gotoBtn) {
        gotoBtn.addEventListener('click', () => actions.navigate('appointments'));
      }
      const periodFilter = document.getElementById('overview-period-filter');
      if (periodFilter) {
        periodFilter.addEventListener('change', (e) => {
          ui.period = e.target.value;
          window.DashboardOverview.render(container, state, actions);
        });
      }
      const categoryFilter = document.getElementById('overview-category-filter');
      if (categoryFilter) {
        categoryFilter.addEventListener('change', (e) => {
          ui.category = e.target.value;
          window.DashboardOverview.render(container, state, actions);
        });
      }
    },
  };
})();
