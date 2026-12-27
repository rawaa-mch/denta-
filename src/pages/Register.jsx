// src/pages/Register.jsx
import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import '../styles/auth.css';
import logo from '../assets/logo.png';
import toothImg from '../assets/hero1.png';

function Register() {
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
      definirErreur("Les mots de passe ne correspondent pas.");
      return;
    }

    if (password.length < 6) {
      definirErreur("Le mot de passe doit contenir au moins 6 caractères.");
      return;
    }

    try {
      // On récupère les utilisateurs existants
      const registeredUsers = JSON.parse(localStorage.getItem('registeredUsers')) || [];
      
      // On vérifie si l'email existe déjà
      const emailExists = registeredUsers.find(u => u.email === email);
      if (emailExists) {
        definirErreur("Cet email est déjà utilisé.");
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
      definirErreur("Erreur lors de l'inscription.");
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-image">
        <img src={toothImg} alt="Dent 3D" />
        <h2>Rejoignez-nous</h2>
        <p>Créez votre compte pour gérer vos rendez-vous.</p>
      </div>

      <div className="auth-form-container">
        <div className="auth-card">
          <img src={logo} alt="Logo" className="auth-logo" />
          <h1 className="auth-title">Inscription</h1>
          <p className="auth-subtitle">Remplissez le formulaire ci-dessous.</p>

          <form className="auth-form" onSubmit={gererInscription}>
            
            <div className="auth-input-group">
              <label>Nom complet</label>
              <input 
                type="text" 
                placeholder="Votre nom"
                value={name}
                onChange={(e) => definirNom(e.target.value)}
                required 
              />
            </div>

            <div className="auth-input-group">
              <label>Email</label>
              <input 
                type="email" 
                placeholder="exemple@app.com"
                value={email}
                onChange={(e) => definirCourriel(e.target.value)}
                required 
              />
            </div>

            <div className="auth-input-group">
              <label>Mot de passe</label>
              <input 
                type="password" 
                placeholder="••••••••"
                value={password}
                onChange={(e) => definirMotDePasse(e.target.value)}
                required 
              />
            </div>

            <div className="auth-input-group">
              <label>Confirmer le mot de passe</label>
              <input 
                type="password" 
                placeholder="••••••••"
                value={confirmPassword}
                onChange={(e) => definirConfirmationMotDePasse(e.target.value)}
                required 
              />
            </div>

            {error && (
              <div className="error-message">
                <i className="bi bi-exclamation-circle-fill"></i> {error}
              </div>
            )}

            <button type="submit" className="btn-auth">
              S'inscrire <i className="bi bi-person-plus-fill"></i>
            </button>
          </form>

          <div className="auth-switch">
            Déjà un compte ? <Link to="/login">Se connecter</Link>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Register;