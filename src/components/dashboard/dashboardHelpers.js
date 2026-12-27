// Fonctions simples et réutilisables pour le tableau de bord

export const DASHBOARD_STORAGE_KEYS = {
  patients: 'denta-patients',
  inventory: 'denta-inventory',
  appointments: 'denta-appointments',
  invoices: 'denta-invoices',
};

export const MEDICAL_RECORDS_STORAGE_KEY = 'denta-medical-records';

// 1. Lire une liste sauvegardée dans le navigateur (localStorage)
export function lireDepuisStockage(key, fallback = []) {
  const savedData = localStorage.getItem(key);
  if (savedData === null) {
    return fallback;
  }

  let parsedData;
  try {
    parsedData = JSON.parse(savedData);
  } catch (error) {
    throw new Error(`Impossible de lire les données « ${key} » dans localStorage.`, { cause: error });
  }

  if (!Array.isArray(parsedData)) {
    throw new Error(`Les données « ${key} » dans localStorage ne sont pas une liste valide.`);
  }

  return parsedData;
}

function chargerDonneesInitiales() {
  return fetch(`${import.meta.env.BASE_URL}dashboard-data.json`)
    .then((response) => {
      if (!response.ok) {
        throw new Error(`Le chargement des données initiales a échoué (${response.status}).`);
      }
      return response.json();
    })
    .then((data) => {
      const lists = ['patients', 'inventory', 'appointments', 'invoices'];
      if (!data || lists.some((key) => !Array.isArray(data[key]))) {
        throw new Error('Le fichier des données initiales a un format invalide.');
      }
      return data;
    });
}

export async function chargerDonneesTableauDeBord() {
  const initialData = await chargerDonneesInitiales();

  return Object.fromEntries(
    Object.entries(DASHBOARD_STORAGE_KEYS).map(([listName, storageKey]) => [
      listName,
      lireDepuisStockage(storageKey, initialData[listName]),
    ])
  );
}

export async function reinitialiserDonneesTableauDeBord() {
  await chargerDonneesInitiales();
  Object.values(DASHBOARD_STORAGE_KEYS).forEach((key) => localStorage.removeItem(key));
  localStorage.removeItem(MEDICAL_RECORDS_STORAGE_KEY);
}

// 2. Calculer automatiquement l'âge à partir de la date de naissance (Jour/Mois/Année)
export function calculerAge(birthDate, birthYearFallback) {
  // Cas 1 : on a une date complète (ex. "15/03/1995")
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

    // Vérifier que la date existe réellement (ex. éviter le 31 février ou une date future)
    const testDate = new Date(year, month - 1, day);
    if (
      testDate.getFullYear() !== year ||
      testDate.getMonth() !== month - 1 ||
      testDate.getDate() !== day ||
      testDate > today
    ) {
      return null;
    }

    // Calcul de l'âge exact en tenant compte du mois et du jour
    let age = currentYear - year;
    const currentMonth = today.getMonth() + 1;
    const currentDay = today.getDate();

    if (currentMonth < month || (currentMonth === month && currentDay < day)) {
      age = age - 1;
    }

    return age;
  }

  // Cas 2 : compatibilité avec les anciens patients qui n'avaient que l'année
  if (birthYearFallback) {
    const year = Number(birthYearFallback);
    const currentYear = new Date().getFullYear();
    if (year >= 1900 && year <= currentYear) {
      return currentYear - year;
    }
  }

  return null;
}

// 3. Transformer l'âge en texte lisible (ex. "32 ans" ou "1 an")
export function afficherAge(birthDate, birthYearFallback) {
  const age = calculerAge(birthDate, birthYearFallback);
  if (age === null) {
    return '—';
  }
  return age > 1 ? `${age} ans` : `${age} an`;
}

// 3 bis. Construire et découper une date au format "JJ/MM/AAAA"
export function formaterDateNaissance(day, month, year) {
  const dd = String(day).padStart(2, '0');
  const mm = String(month).padStart(2, '0');
  return `${dd}/${mm}/${year}`;
}

export function lireDateNaissance(birthDate, birthYearFallback) {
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

// 4. Récupérer les 2 initiales d'un nom complet (ex. "Sara Bennani" -> "SB")
export function obtenirInitiales(fullName) {
  const words = fullName.trim().split(' ');
  let initials = '';

  for (let i = 0; i < words.length; i++) {
    const word = words[i];
    if (word.length > 0 && initials.length < 2) {
      initials += word[0].toUpperCase();
    }
  }

  return initials;
}

// 5. Formater un montant en dirhams (ex. 1200 -> "1 200 DH")
export function formaterMontant(amount) {
  return `${Number(amount).toLocaleString('fr-FR')} DH`;
}

// 6. Transformer une date en texte "AAAA-MM-JJ" (ex. "2026-12-24")
export function formaterCleDate(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

// 7. Ajouter ou retirer des jours à une date
export function ajouterJours(date, days) {
  const nextDate = new Date(date);
  nextDate.setDate(nextDate.getDate() + days);
  return nextDate;
}

// 8. Trouver le lundi de la semaine d'une date
export function debutDeSemaine(date) {
  const monday = new Date(date);
  monday.setHours(0, 0, 0, 0);
  const dayOffset = (monday.getDay() + 6) % 7;
  monday.setDate(monday.getDate() - dayOffset);
  return monday;
}

// 9. Vérifier si deux dates correspondent au même jour
export function estMemeJour(date1, date2) {
  return (
    date1.getFullYear() === date2.getFullYear() &&
    date1.getMonth() === date2.getMonth() &&
    date1.getDate() === date2.getDate()
  );
}

export function comparerValeurs(a, b) {
  if (typeof a === 'number' && typeof b === 'number') {
    return a - b;
  }
  return String(a ?? '').localeCompare(String(b ?? ''), 'fr', { numeric: true, sensitivity: 'base' });
}

export function exporterCSV(nomFichier, colonnes, lignes) {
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
