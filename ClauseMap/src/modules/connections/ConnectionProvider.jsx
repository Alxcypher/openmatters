import React, { createContext, useContext } from 'react';
import { useConnections } from './useConnections';

const ConnectionContext = createContext(null);

export function ConnectionProvider({ children }) {
  const connections = useConnections();
  return <ConnectionContext.Provider value={connections}>{children}</ConnectionContext.Provider>;
}

export function useConnectionContext() {
  const ctx = useContext(ConnectionContext);
  if (!ctx) throw new Error('useConnectionContext must be used within ConnectionProvider');
  return ctx;
}
