'use strict';

// Page Contact : prise de rendez-vous enregistrée dans localStorage + notification admin
(function () {
  const appointmentColors = ['blue', 'purple', 'green', 'orange'];
  const hoursList = ['09:00', '10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00', '17:00'];

  document.addEventListener('DOMContentLoaded', () => {
    const form = document.getElementById('contact-form');
    const nameInput = document.getElementById('contact-name');
    const emailInput = document.getElementById('contact-email');
    const dateInput = document.getElementById('contact-appointment-date');
    const timeSelect = document.getElementById('contact-appointment-time');
    const messageInput = document.getElementById('contact-message');
    const successBanner = document.getElementById('contact-success');

    if (!form) return;

    const { DASHBOARD_STORAGE_KEYS, APPOINTMENT_NOTIFICATIONS_KEY, formaterCleDate, readList } = window.DentaUtils;
    const todayKey = formaterCleDate(new Date());

    dateInput.min = todayKey;
    dateInput.value = todayKey;

    timeSelect.innerHTML = hoursList
      .map((hour) => `<option value="${hour}">${hour}</option>`)
      .join('');
    timeSelect.value = '09:00';

    const hideSuccess = () => {
      successBanner.style.display = 'none';
    };

    [nameInput, emailInput, dateInput, timeSelect, messageInput].forEach((el) => {
      el.addEventListener('input', hideSuccess);
      el.addEventListener('change', hideSuccess);
    });

    form.addEventListener('submit', (e) => {
      e.preventDefault();

      const rendezVous = readList(DASHBOARD_STORAGE_KEYS.appointments);
      const nouveauRdv = {
        id: Date.now(),
        date: dateInput.value,
        start: timeSelect.value,
        duration: 60,
        patient: nameInput.value.trim(),
        reason: messageInput.value.trim(),
        status: 'En attente',
        color: appointmentColors[rendezVous.length % appointmentColors.length],
      };

      localStorage.setItem(
        DASHBOARD_STORAGE_KEYS.appointments,
        JSON.stringify([...rendezVous, nouveauRdv])
      );

      const notifs = readList(APPOINTMENT_NOTIFICATIONS_KEY);
      const nouvelleNotif = {
        id: nouveauRdv.id,
        patient: nouveauRdv.patient,
        date: nouveauRdv.date,
        start: nouveauRdv.start,
      };
      localStorage.setItem(
        APPOINTMENT_NOTIFICATIONS_KEY,
        JSON.stringify([...notifs, nouvelleNotif])
      );

      nameInput.value = '';
      emailInput.value = '';
      dateInput.value = todayKey;
      timeSelect.value = '09:00';
      messageInput.value = '';
      successBanner.textContent = window.DentaI18n.t('contact.success');
      successBanner.style.display = 'block';
    });
  });
})();
