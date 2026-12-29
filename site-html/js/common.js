'use strict';

// Fonctions partagées : Navbar, Footer, Dark Mode, Session et utilitaires
(function () {
  const { t, setLang, getLang, applyTranslations, onLangChange } = window.DentaI18n;

  const DASHBOARD_STORAGE_KEYS = {
    patients: 'denta-patients',
    inventory: 'denta-inventory',
    appointments: 'denta-appointments',
    invoices: 'denta-invoices',
    records: 'denta-medical-records-list',
  };
  const MEDICAL_RECORDS_STORAGE_KEY = 'denta-medical-records';
  const APPOINTMENT_NOTIFICATIONS_KEY = 'denta-appointment-notifications';

  const DEFAULT_DASHBOARD_DATA = {
    patients: [],
    inventory: [],
    appointments: [],
    invoices: [],
  };

  // Classe ES6 (POO) pour la gestion centralisée des données avec localStorage + fetch
  class DentaStore {
    constructor(keys) {
      this.keys = keys;
    }

    debounce(fn, delay = 250) {
      let timer = null;
      return (...args) => {
        clearTimeout(timer);
        timer = setTimeout(() => fn(...args), delay);
      };
    }

    async fetchInitialData() {
      try {
        const response = await fetch('data/dashboard-data.json');
        if (!response.ok) throw new Error('dash.helper.loadFailed');
        const data = await response.json();
        return {
          patients: Array.isArray(data.patients) ? data.patients : [],
          inventory: Array.isArray(data.inventory) ? data.inventory : [],
          appointments: Array.isArray(data.appointments) ? data.appointments : [],
          invoices: Array.isArray(data.invoices) ? data.invoices : [],
        };
      } catch {
        return DEFAULT_DASHBOARD_DATA;
      }
    }
  }

  const storeInstance = new DentaStore(DASHBOARD_STORAGE_KEYS);

  const LANG_LABELS = {
    fr: 'FR',
    ar: 'العربية',
    en: 'EN',
  };

  function escapeHtml(value) {
    return String(value ?? '')
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;')
      .replaceAll('"', '&quot;')
      .replaceAll("'", '&#39;');
  }

  function getSession() {
    try {
      const raw = localStorage.getItem('session');
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }

  function readList(key, fallback = []) {
    try {
      const raw = localStorage.getItem(key);
      if (raw === null) return fallback;
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : fallback;
    } catch {
      return fallback;
    }
  }

  function saveList(key, value) {
    localStorage.setItem(key, JSON.stringify(value));
  }

  function upsertListItem(list, item, idKey = 'id', prepend = true) {
    const index = list.findIndex((entry) => entry[idKey] === item[idKey]);
    if (index === -1) return prepend ? [item, ...list] : [...list, item];
    return list.map((entry, entryIndex) => (entryIndex === index ? item : entry));
  }

  function updateListItem(list, id, changes, idKey = 'id') {
    return list.map((item) => (item[idKey] === id ? { ...item, ...changes } : item));
  }

  function removeListItem(list, id, idKey = 'id') {
    return list.filter((item) => item[idKey] !== id);
  }

  function readListStrict(key, fallback = []) {
    const savedData = localStorage.getItem(key);
    if (savedData === null) {
      return fallback;
    }
    let parsedData;
    try {
      parsedData = JSON.parse(savedData);
    } catch (error) {
      throw new Error('dash.helper.readError', { cause: error });
    }
    if (!Array.isArray(parsedData)) {
      throw new Error('dash.helper.invalidList');
    }
    return parsedData;
  }

  async function chargerDonneesTableauDeBord() {
    const initialData = await storeInstance.fetchInitialData();
    return {
      patients: readListStrict(DASHBOARD_STORAGE_KEYS.patients, initialData.patients),
      inventory: readListStrict(DASHBOARD_STORAGE_KEYS.inventory, initialData.inventory),
      appointments: readListStrict(DASHBOARD_STORAGE_KEYS.appointments, initialData.appointments),
      invoices: readListStrict(DASHBOARD_STORAGE_KEYS.invoices, initialData.invoices),
    };
  }

  function reinitialiserDonneesTableauDeBord() {
    Object.values(DASHBOARD_STORAGE_KEYS).forEach((key) => localStorage.removeItem(key));
    localStorage.removeItem(MEDICAL_RECORDS_STORAGE_KEY);
    localStorage.removeItem(APPOINTMENT_NOTIFICATIONS_KEY);
  }

  function calculerAge(birthDate, birthYearFallback) {
    if (birthDate) {
      let day = 0;
      let month = 0;
      let year = 0;

      if (birthDate.includes('/')) {
        const parts = birthDate.split('/');
        day = Number(parts[0]);
        month = Number(parts[1]);
        year = Number(parts[2]);
      } else if (birthDate.includes('-')) {
        const parts = birthDate.split('-');
        year = Number(parts[0]);
        month = Number(parts[1]);
        day = Number(parts[2]);
      }

      const today = new Date();
      const currentYear = today.getFullYear();

      if (!day || !month || !year || year < 1900 || year > currentYear) {
        return null;
      }

      const testDate = new Date(year, month - 1, day);
      if (
        testDate.getFullYear() !== year ||
        testDate.getMonth() !== month - 1 ||
        testDate.getDate() !== day ||
        testDate > today
      ) {
        return null;
      }

      let age = currentYear - year;
      const currentMonth = today.getMonth() + 1;
      const currentDay = today.getDate();

      if (currentMonth < month || (currentMonth === month && currentDay < day)) {
        age -= 1;
      }

      return age;
    }

    if (birthYearFallback) {
      const year = Number(birthYearFallback);
      const currentYear = new Date().getFullYear();
      if (year >= 1900 && year <= currentYear) {
        return currentYear - year;
      }
    }

    return null;
  }

  function afficherAge(birthDate, birthYearFallback) {
    const age = calculerAge(birthDate, birthYearFallback);
    if (age === null) return '—';
    return age > 1 ? `${age} ans` : `${age} an`;
  }

  function formaterDateNaissance(day, month, year) {
    return `${String(day).padStart(2, '0')}/${String(month).padStart(2, '0')}/${year}`;
  }

  function lireDateNaissance(birthDate, birthYearFallback) {
    if (birthDate && birthDate.includes('/')) {
      const parts = birthDate.split('/');
      return {
        day: parts[0] || '',
        month: parts[1] || '',
        year: parts[2] || '',
      };
    }
    return {
      day: '',
      month: '',
      year: birthYearFallback ? String(birthYearFallback) : '',
    };
  }

  function obtenirInitiales(fullName) {
    const words = String(fullName || '').trim().split(' ');
    let initials = '';
    for (let i = 0; i < words.length; i++) {
      const word = words[i];
      if (word.length > 0 && initials.length < 2) {
        initials += word[0].toUpperCase();
      }
    }
    return initials;
  }

  function formaterMontant(amount) {
    return `${Number(amount).toLocaleString('fr-FR')} DH`;
  }

  function formaterCleDate(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  function ajouterJours(date, days) {
    const nextDate = new Date(date);
    nextDate.setDate(nextDate.getDate() + days);
    return nextDate;
  }

  function debutDeSemaine(date) {
    const monday = new Date(date);
    monday.setHours(0, 0, 0, 0);
    const dayOffset = (monday.getDay() + 6) % 7;
    monday.setDate(monday.getDate() - dayOffset);
    return monday;
  }

  function estMemeJour(date1, date2) {
    return (
      date1.getFullYear() === date2.getFullYear() &&
      date1.getMonth() === date2.getMonth() &&
      date1.getDate() === date2.getDate()
    );
  }

  function comparerValeurs(a, b) {
    if (typeof a === 'number' && typeof b === 'number') {
      return a - b;
    }
    return String(a ?? '').localeCompare(String(b ?? ''), 'fr', { numeric: true, sensitivity: 'base' });
  }

  function exporterCSV(nomFichier, colonnes, lignes) {
    const echapperCellule = (valeur) => `"${String(valeur ?? '').replaceAll('"', '""')}"`;
    const contenu = [
      colonnes.map(echapperCellule).join(','),
      ...lignes.map((ligne) => ligne.map(echapperCellule).join(',')),
    ].join('\r\n');
    const fichier = new Blob([`\uFEFF${contenu}`], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(fichier);
    const lien = document.createElement('a');
    lien.href = url;
    lien.download = nomFichier;
    lien.click();
    URL.revokeObjectURL(url);
  }

  function renderPagination({
    page,
    totalItems,
    itemsPerPage,
    sizeId,
    prevId,
    nextId,
    ariaLabelKey = 'dash.pagination.itemsPerPageAria',
  }) {
    if (!totalItems) return '';

    const totalPages = Math.max(1, Math.ceil(totalItems / itemsPerPage));
    const start = (page - 1) * itemsPerPage + 1;
    const end = Math.min(page * itemsPerPage, totalItems);

    return `
      <div class="pagination-bar">
        <label class="pagination-size">
          ${escapeHtml(t('common.show'))}
          <select id="${sizeId}" aria-label="${escapeHtml(t(ariaLabelKey))}">
            ${[10, 25, 50]
              .map((size) => `<option value="${size}" ${itemsPerPage === size ? 'selected' : ''}>${size}</option>`)
              .join('')}
          </select>
          ${escapeHtml(t('common.itemsPerPage'))}
        </label>
        <span>${escapeHtml(t('dash.pagination.showing'))} ${start} ${escapeHtml(t('dash.pagination.to'))} ${end} ${escapeHtml(t('dash.pagination.of'))} ${totalItems}</span>
        <div class="pagination-controls">
          <button type="button" class="pagination-btn" id="${prevId}" ${page <= 1 ? 'disabled' : ''}>
            <i class="bi bi-chevron-left" aria-hidden="true"></i> ${escapeHtml(t('common.prev'))}
          </button>
          <span class="pagination-page-info">${escapeHtml(t('common.page'))} ${page} / ${totalPages}</span>
          <button type="button" class="pagination-btn" id="${nextId}" ${page >= totalPages ? 'disabled' : ''}>
            ${escapeHtml(t('common.next'))} <i class="bi bi-chevron-right" aria-hidden="true"></i>
          </button>
        </div>
      </div>
    `;
  }

  // Appliquer le thème sombre au chargement immédiat
  function isDarkMode() {
    return localStorage.getItem('theme') === 'dark';
  }

  function applyTheme(dark) {
    document.body.classList.toggle('dark', dark);
    localStorage.setItem('theme', dark ? 'dark' : 'light');
    const btn = document.getElementById('theme-toggle-btn');
    if (btn) {
      btn.setAttribute('title', dark ? t('nav.lightMode') : t('nav.darkMode'));
      btn.setAttribute('aria-label', dark ? t('nav.enableLight') : t('nav.enableDark'));
      const icon = btn.querySelector('i');
      if (icon) icon.className = dark ? 'bi bi-sun-fill' : 'bi bi-moon-fill';
    }
  }

  function renderNavbar() {
    const mount = document.getElementById('site-navbar');
    if (!mount) return;

    const currentPage = document.body.getAttribute('data-page') || 'home';
    const session = getSession();
    const dark = isDarkMode();
    const activeLang = getLang();

    const langButtons = LANGUES.map(
      (code) =>
        `<button type="button" data-lang="${code}" class="${activeLang === code ? 'is-active' : ''}" aria-pressed="${activeLang === code ? 'true' : 'false'}">${LANG_LABELS[code]}</button>`
    ).join('');

    const navLinkClass = (page) => (currentPage === page ? 'nav-link active' : 'nav-link');

    mount.innerHTML = `
      <nav class="navbar" id="navbar">
        <div class="navbar-container">
          <a href="index.html" class="navbar-logo">
            <img src="assets/logo.png" alt="${escapeHtml(t('nav.logoAlt'))}" class="logo-img" />
          </a>

          <ul class="navbar-links" id="navbar-links">
            <li><a href="index.html" class="${navLinkClass('home')}">${escapeHtml(t('nav.home'))}</a></li>
            <li><a href="about.html" class="${navLinkClass('about')}">${escapeHtml(t('nav.about'))}</a></li>
            <li><a href="contact.html" class="${navLinkClass('contact')}">${escapeHtml(t('nav.contact'))}</a></li>
            ${
              session && session.role === 'admin'
                ? `<li><a href="dashboard.html" class="${navLinkClass('dashboard')}">${escapeHtml(t('nav.dashboard'))}</a></li>`
                : ''
            }
          </ul>

          <div class="navbar-actions">
            <div class="language-selector" role="group" aria-label="Langue / اللغة / Language">
              ${langButtons}
            </div>

            <button
              type="button"
              id="theme-toggle-btn"
              class="btn-theme"
              title="${escapeHtml(dark ? t('nav.lightMode') : t('nav.darkMode'))}"
              aria-label="${escapeHtml(dark ? t('nav.enableLight') : t('nav.enableDark'))}"
            >
              <i class="${dark ? 'bi bi-sun-fill' : 'bi bi-moon-fill'}"></i>
            </button>

            ${
              session
                ? `
                  <span class="user-greeting">${escapeHtml(t('nav.hello'))} ${escapeHtml(session.name)}</span>
                  <button type="button" id="logout-btn" class="btn-login btn-logout">
                    <i class="bi bi-box-arrow-right"></i> ${escapeHtml(t('nav.logout'))}
                  </button>
                `
                : `
                  <a href="login.html" class="btn-login">
                    <i class="bi bi-box-arrow-in-right"></i> ${escapeHtml(t('nav.login'))}
                  </a>
                `
            }
          </div>

          <button type="button" class="navbar-toggle" id="navbar-toggle" aria-label="Menu">
            <span></span><span></span><span></span>
          </button>
        </div>
      </nav>
    `;

    mount.querySelectorAll('.language-selector button[data-lang]').forEach((btn) => {
      btn.addEventListener('click', () => setLang(btn.getAttribute('data-lang')));
    });

    const themeBtn = document.getElementById('theme-toggle-btn');
    if (themeBtn) {
      themeBtn.addEventListener('click', () => applyTheme(!isDarkMode()));
    }

    const logoutBtn = document.getElementById('logout-btn');
    if (logoutBtn) {
      logoutBtn.addEventListener('click', () => {
        localStorage.removeItem('session');
        window.location.href = 'login.html';
      });
    }

    const toggleBtn = document.getElementById('navbar-toggle');
    const navLinks = document.getElementById('navbar-links');
    if (toggleBtn && navLinks) {
      toggleBtn.addEventListener('click', () => {
        navLinks.classList.toggle('open');
      });
    }
  }

  function renderFooter() {
    const mount = document.getElementById('site-footer');
    if (!mount) return;

    mount.innerHTML = `
      <footer class="footer">
        <div class="footer-wave">
          <svg viewBox="0 0 1440 200" preserveAspectRatio="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M0,120 C150,160 300,80 450,100 C600,120 700,180 850,150 C1000,120 1100,60 1250,80 C1350,90 1400,120 1440,110 L1440,200 L0,200 Z" fill="var(--primary-dark)" />
          </svg>
        </div>

        <div class="footer-container">
          <div class="footer-col">
            <img src="assets/logo.png" alt="${escapeHtml(t('nav.logoAlt'))}" class="footer-logo" />
            <p class="footer-desc">${escapeHtml(t('footer.desc'))}</p>
            <div class="social-links">
              <a href="#"><i class="bi bi-facebook"></i></a>
              <a href="#"><i class="bi bi-instagram"></i></a>
              <a href="#"><i class="bi bi-whatsapp"></i></a>
              <a href="#"><i class="bi bi-linkedin"></i></a>
            </div>
          </div>

          <div class="footer-col">
            <h3>${escapeHtml(t('footer.quickLinks'))}</h3>
            <ul class="footer-links">
              <li><a href="index.html">${escapeHtml(t('nav.home'))}</a></li>
              <li><a href="about.html">${escapeHtml(t('nav.about'))}</a></li>
              <li><a href="index.html#specialites">${escapeHtml(t('specialties.title'))}</a></li>
              <li><a href="contact.html">${escapeHtml(t('footer.contact'))}</a></li>
            </ul>
          </div>

          <div class="footer-col">
            <h3>${escapeHtml(t('footer.hours'))}</h3>
            <ul class="footer-links">
              <li>${escapeHtml(t('footer.weekdays'))} <span>09h00 - 19h00</span></li>
              <li>${escapeHtml(t('footer.saturday'))} <span>09h00 - 14h00</span></li>
              <li>${escapeHtml(t('footer.sunday'))} <span>${escapeHtml(t('footer.closed'))}</span></li>
            </ul>
          </div>

          <div class="footer-col">
            <h3>${escapeHtml(t('footer.contact'))}</h3>
            <ul class="footer-contact">
              <li><i class="bi bi-geo-alt-fill"></i> ${escapeHtml(t('footer.address'))}</li>
              <li><i class="bi bi-telephone-fill"></i> +212 6 52 23 93 85</li>
              <li><i class="bi bi-envelope-fill"></i> contact@dentacare.ma</li>
            </ul>
          </div>
        </div>

        <div class="footer-bottom">
          <p>&copy; 2026 ${escapeHtml(t('footer.rights'))}</p>
        </div>
      </footer>
    `;
  }

  onLangChange(() => {
    renderNavbar();
    renderFooter();
  });

  document.addEventListener('DOMContentLoaded', () => {
    applyTheme(isDarkMode());
    renderNavbar();
    renderFooter();
    applyTranslations();
  });

  window.DentaUtils = {
    DASHBOARD_STORAGE_KEYS,
    MEDICAL_RECORDS_STORAGE_KEY,
    APPOINTMENT_NOTIFICATIONS_KEY,
    DentaStore,
    debounce(fn, delay = 250) {
      return storeInstance.debounce(fn, delay);
    },
    escapeHtml,
    getSession,
    readList,
    saveList,
    upsertListItem,
    updateListItem,
    removeListItem,
    chargerDonneesTableauDeBord,
    reinitialiserDonneesTableauDeBord,
    calculerAge,
    afficherAge,
    formaterDateNaissance,
    lireDateNaissance,
    obtenirInitiales,
    formaterMontant,
    formaterCleDate,
    ajouterJours,
    debutDeSemaine,
    estMemeJour,
    comparerValeurs,
    exporterCSV,
    renderPagination,
    renderNavbar,
    renderFooter,
  };
})();
