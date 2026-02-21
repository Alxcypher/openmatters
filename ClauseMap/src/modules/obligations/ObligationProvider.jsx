import React, { createContext, useContext } from 'react';
import { useObligations } from './useObligations';

const ObligationContext = createContext(null);

export function ObligationProvider({ children }) {
  const obligations = useObligations();
  return <ObligationContext.Provider value={obligations}>{children}</ObligationContext.Provider>;
}

export function useObligationContext() {
  const ctx = useContext(ObligationContext);
  if (!ctx) throw new Error('useObligationContext must be used within ObligationProvider');
  return ctx;
}
