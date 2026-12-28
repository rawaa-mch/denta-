// src/pages/Register.jsx
import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import '../styles/auth.css';
import logo from '../assets/logo.png';
import toothImg from '../assets/hero1.png';
import { useLangue } from '../i18n/i18n.jsx';

function Register() {
  const { t } = useLangue();
  const navigate = useNavigate();

  const [name, definirNom] = useState('');
  const [email, definirCourriel] = useState('');
  const [password, definirMotDePasse] = useState('');
  const [confirmPassword, definirConfirmationMotDePasse] = useState('');
  const [error, definirErreur] = useState('');

  const gererInscription = (e) => {
    e.preventDefault();
    definirErreur('');

    // Validation de base
    if (password !== confirmPassword) {
      definirErreur('register.errorMismatch');
      return;
    }

    if (password.length < 6) {
      definirErreur('register.errorShort');
      return;
    }

    try {
      // On récupère les utilisateurs existants
      const registeredUsers = JSON.parse(localStorage.getItem('registeredUsers')) || [];
      
      // On vérifie si l'email existe déjà
      const emailExists = registeredUsers.find(u => u.email === email);
      if (emailExists) {
        definirErreur('register.errorEmailUsed');
        return;
      }

      // On crée le nouvel utilisateur
      const newUser = {
        name: name,
        email: email,
        password: password,
        role: 'user' // Par défaut, les nouveaux inscrits sont des "users"
      };

      // On l'ajoute et on sauvegarde dans le localStorage
      const updatedUsers = [...registeredUsers, newUser];
      localStorage.setItem('registeredUsers', JSON.stringify(updatedUsers));

      // On connecte l'utilisateur directement
      localStorage.setItem('session', JSON.stringify(newUser));
      
      // Les comptes inscrits sont des utilisateurs, pas des administrateurs.
      navigate('/');

    } catch (err) {
      console.error(err);
      definirErreur('register.errorGeneric');
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-image">
        <img src={toothImg} alt={t('login.imageAlt')} />
        <h2>{t('register.welcome')}</h2>
        <p>{t('register.welcomeDesc')}</p>
      </div>

      <div className="auth-form-container">
        <div className="auth-card">
          <img src={logo} alt={t('login.logoAlt')} className="auth-logo" />
          <h1 className="auth-title">{t('register.title')}</h1>
          <p className="auth-subtitle">{t('register.subtitle')}</p>

          <form className="auth-form" onSubmit={gererInscription}>
            
            <div className="auth-input-group">
              <label>{t('form.fullName')}</label>
              <input 
                type="text" 
                placeholder={t('form.namePlaceholder')}
                value={name}
                onChange={(e) => definirNom(e.target.value)}
                required 
              />
            </div>

            <div className="auth-input-group">
              <label>{t('form.email')}</label>
              <input 
                type="email" 
                placeholder={t('form.emailPlaceholder')}
                value={email}
                onChange={(e) => definirCourriel(e.target.value)}
                required 
              />
            </div>

            <div className="auth-input-group">
              <label>{t('form.password')}</label>
              <input 
                type="password" 
                placeholder={t('form.passwordPlaceholder')}
                value={password}
                onChange={(e) => definirMotDePasse(e.target.value)}
                required 
              />
            </div>

            <div className="auth-input-group">
              <label>{t('form.confirmPassword')}</label>
              <input 
                type="password" 
                placeholder={t('form.passwordPlaceholder')}
                value={confirmPassword}
                onChange={(e) => definirConfirmationMotDePasse(e.target.value)}
                required 
              />
            </div>

            {error && (
              <div className="error-message">
                <i className="bi bi-exclamation-circle-fill"></i> {t(error)}
              </div>
            )}

            <button type="submit" className="btn-auth">
              {t('register.submit')} <i className="bi bi-person-plus-fill"></i>
            </button>
          </form>

          <div className="auth-switch">
            {t('register.hasAccount')} <Link to="/login">{t('register.loginLink')}</Link>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Register;