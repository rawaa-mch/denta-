'use strict';

// Gestion de la langue (FR / AR / EN) et de la direction RTL / LTR
(function () {
  const saved = localStorage.getItem('langue');
  let currentLang = LANGUES.includes(saved) ? saved : LANGUE_PAR_DEFAUT;

  function applyDocumentLang(lang) {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
  }

  function t(key) {
    const dict = translations[currentLang];
    if (dict && dict[key] !== undefined) return dict[key];
    if (translations.fr && translations.fr[key] !== undefined) return translations.fr[key];
    return key;
  }

  function getLocale() {
    return currentLang === 'ar' ? 'ar-MA' : currentLang === 'en' ? 'en-GB' : 'fr-FR';
  }

  function applyTranslations(root = document) {
    const attributes = [
      ['data-i18n', 'textContent'],
      ['data-i18n-placeholder', 'placeholder'],
      ['data-i18n-alt', 'alt'],
      ['data-i18n-aria', 'aria-label'],
      ['data-i18n-title', 'title'],
    ];

    attributes.forEach(([selector, attribute]) => {
      root.querySelectorAll(`[${selector}]`).forEach((el) => {
        const value = t(el.getAttribute(selector));
        if (attribute === 'textContent') el.textContent = value;
        else el.setAttribute(attribute, value);
      });
    });
  }

  const listeners = [];

  function setLang(lang) {
    if (!LANGUES.includes(lang)) return;
    currentLang = lang;
    localStorage.setItem('langue', lang);
    applyDocumentLang(lang);
    applyTranslations();
    document.querySelectorAll('.language-selector button[data-lang]').forEach((btn) => {
      const active = btn.getAttribute('data-lang') === lang;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
    listeners.forEach((cb) => cb(lang));
  }

  function onLangChange(cb) {
    listeners.push(cb);
  }

  applyDocumentLang(currentLang);

  window.DentaI18n = {
    getLang() {
      return currentLang;
    },
    setLang,
    t,
    getLocale,
    applyTranslations,
    onLangChange,
  };
})();
