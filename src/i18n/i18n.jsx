import { createContext, useContext, useEffect, useState } from 'react';
import { LANGUE_PAR_DEFAUT, LANGUES, translations } from './translations';

const LangueContext = createContext(null);

export function FournisseurLangue({ children }) {
  const [langue, definirLangue] = useState(() => {
    const sauvegardee = localStorage.getItem('langue');
    return LANGUES.includes(sauvegardee) ? sauvegardee : LANGUE_PAR_DEFAUT;
  });

  useEffect(() => {
    localStorage.setItem('langue', langue);
    document.documentElement.lang = langue;
    document.documentElement.dir = langue === 'ar' ? 'rtl' : 'ltr';
  }, [langue]);

  const t = (cle) =>
    translations[langue]?.[cle] ?? translations.fr[cle] ?? cle;

  return (
    <LangueContext.Provider value={{ langue, definirLangue, t }}>
      {children}
    </LangueContext.Provider>
  );
}

export function useLangue() {
  return useContext(LangueContext);
}
