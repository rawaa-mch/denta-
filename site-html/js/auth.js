'use strict';

// Pages Login & Register (authentification de démonstration via localStorage)
(function () {
  const { t, onLangChange } = window.DentaI18n;
  const { escapeHtml, readList } = window.DentaUtils;

  const defaultUsers = [
    { email: 'admin@app.com', password: 'admin123', role: 'admin', name: 'Dr. Admin' },
    { email: 'user@app.com', password: 'user123', role: 'user', name: 'Secrétaire' },
  ];

  let lastErrorKey = '';

  function showError(container, key) {
    lastErrorKey = key;
    if (!container) return;
    if (!key) {
      container.style.display = 'none';
      container.innerHTML = '';
      return;
    }
    container.innerHTML = `<i class="bi bi-exclamation-circle-fill"></i> ${escapeHtml(t(key))}`;
    container.style.display = 'flex';
  }

  document.addEventListener('DOMContentLoaded', () => {
    const loginForm = document.getElementById('login-form');
    const loginError = document.getElementById('login-error');

    if (loginForm) {
      loginForm.addEventListener('submit', (e) => {
        e.preventDefault();
        showError(loginError, '');

        try {
          const email = document.getElementById('login-email').value.trim();
          const password = document.getElementById('login-password').value;
          const registeredUsers = readList('registeredUsers');
          const allUsers = [...defaultUsers, ...registeredUsers];

          const user = allUsers.find((u) => u.email === email && u.password === password);
          if (user) {
            localStorage.setItem('session', JSON.stringify(user));
            window.location.href = user.role === 'admin' ? 'dashboard.html' : 'index.html';
          } else {
            showError(loginError, 'login.errorInvalid');
          }
        } catch (err) {
          console.error(err);
          showError(loginError, 'login.errorGeneric');
        }
      });

      onLangChange(() => {
        if (lastErrorKey) showError(loginError, lastErrorKey);
      });
    }

    const registerForm = document.getElementById('register-form');
    const registerError = document.getElementById('register-error');

    if (registerForm) {
      registerForm.addEventListener('submit', (e) => {
        e.preventDefault();
        showError(registerError, '');

        const name = document.getElementById('register-name').value.trim();
        const email = document.getElementById('register-email').value.trim();
        const password = document.getElementById('register-password').value;
        const confirmPassword = document.getElementById('register-confirm').value;

        if (password !== confirmPassword) {
          showError(registerError, 'register.errorMismatch');
          return;
        }
        if (password.length < 6) {
          showError(registerError, 'register.errorShort');
          return;
        }

        try {
          const registeredUsers = readList('registeredUsers');
          const emailExists = registeredUsers.find((u) => u.email === email);
          if (emailExists) {
            showError(registerError, 'register.errorEmailUsed');
            return;
          }

          const newUser = { name, email, password, role: 'user' };
          localStorage.setItem('registeredUsers', JSON.stringify([...registeredUsers, newUser]));
          localStorage.setItem('session', JSON.stringify(newUser));
          window.location.href = 'index.html';
        } catch (err) {
          console.error(err);
          showError(registerError, 'register.errorGeneric');
        }
      });

      onLangChange(() => {
        if (lastErrorKey) showError(registerError, lastErrorKey);
      });
    }
  });
})();
