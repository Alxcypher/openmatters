import React, { createContext, useContext } from 'react';
import { useContracts } from './useContracts';

const ContractContext = createContext(null);

export function ContractProvider({ children }) {
  const contracts = useContracts();
  return <ContractContext.Provider value={contracts}>{children}</ContractContext.Provider>;
}

export function useContractContext() {
  const ctx = useContext(ContractContext);
  if (!ctx) throw new Error('useContractContext must be used within ContractProvider');
  return ctx;
}
