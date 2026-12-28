// src/main.jsx
import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom' // <-- Import
import App from './App.jsx'
import { FournisseurLangue } from './i18n/i18n.jsx'
import './index.css'

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter> {/* <-- On enveloppe App avec BrowserRouter */}
      <FournisseurLangue>
        <App />
      </FournisseurLangue>
    </BrowserRouter>
  </React.StrictMode>,
)