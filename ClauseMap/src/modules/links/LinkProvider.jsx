import React, { createContext, useContext } from 'react';
import { useLinks } from './useLinks';

const LinkContext = createContext(null);

export function LinkProvider({ children }) {
  const links = useLinks();
  return <LinkContext.Provider value={links}>{children}</LinkContext.Provider>;
}

export function useLinkContext() {
  const ctx = useContext(LinkContext);
  if (!ctx) throw new Error('useLinkContext must be used within LinkProvider');
  return ctx;
}
