// Fonctions simples et réutilisables pour le tableau de bord

// 1. Lire une liste sauvegardée dans le navigateur (localStorage)
export function loadFromStorage(key) {
  try {
    const savedData = localStorage.getItem(key);
    if (!savedData) {
      return [];
    }
    const parsedData = JSON.parse(savedData);
    return Array.isArray(parsedData) ? parsedData : [];
  } catch (error) {
    console.error('Erreur de lecture localStorage :', error);
    return [];
  }
}

// 2. Calculer automatiquement l'âge à partir de la date de naissance (Jour/Mois/Année)
export function calculateAge(birthDate, birthYearFallback) {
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
export function formatAge(birthDate, birthYearFallback) {
  const age = calculateAge(birthDate, birthYearFallback);
  if (age === null) {
    return '—';
  }
  return age > 1 ? `${age} ans` : `${age} an`;
}

// 3 bis. Construire et découper une date au format "JJ/MM/AAAA"
export function formatBirthDate(day, month, year) {
  const dd = String(day).padStart(2, '0');
  const mm = String(month).padStart(2, '0');
  return `${dd}/${mm}/${year}`;
}

export function parseBirthDate(birthDate, birthYearFallback) {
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
export function getInitials(fullName) {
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
export function formatCurrency(amount) {
  return `${Number(amount).toLocaleString('fr-FR')} DH`;
}

// 6. Transformer une date en texte "AAAA-MM-JJ" (ex. "2026-12-24")
export function formatDateKey(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

// 7. Ajouter ou retirer des jours à une date
export function addDays(date, days) {
  const nextDate = new Date(date);
  nextDate.setDate(nextDate.getDate() + days);
  return nextDate;
}

// 8. Trouver le lundi de la semaine d'une date
export function startOfWeek(date) {
  const monday = new Date(date);
  monday.setHours(0, 0, 0, 0);
  const dayOffset = (monday.getDay() + 6) % 7;
  monday.setDate(monday.getDate() - dayOffset);
  return monday;
}

// 9. Vérifier si deux dates correspondent au même jour
export function isSameDay(date1, date2) {
  return (
    date1.getFullYear() === date2.getFullYear() &&
    date1.getMonth() === date2.getMonth() &&
    date1.getDate() === date2.getDate()
  );
}
