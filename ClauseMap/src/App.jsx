import React, { useState, useMemo } from 'react';
import { AuthProvider, useAuthContext } from './modules/auth/AuthProvider';
import { ContractProvider, useContractContext } from './modules/contracts/ContractProvider';
import { ObligationProvider } from './modules/obligations/ObligationProvider';
import { ConnectionProvider } from './modules/connections/ConnectionProvider';
import { LinkProvider } from './modules/links/LinkProvider';
import LoginScreen from './modules/auth/LoginScreen';
import Dashboard from './modules/contracts/Dashboard';
import ContractViewer from './modules/navigator/ContractViewer';

function AppContent() {
  const { isAuthenticated, login, register, loginWithGoogle } = useAuthContext();
  const { activeContract, contracts, selectContract } = useContractContext();
  const [view, setView] = useState('dashboard');
  const [activeContractId, setActiveContractId] = useState(null);

  // Derive contractFull from the contracts array so it survives refresh
  const activeContractFull = useMemo(
    () => contracts.find(c => c.id === activeContractId) || null,
    [contracts, activeContractId]
  );

  if (!isAuthenticated) {
    return <LoginScreen onAuth={{ login, register, loginWithGoogle }} />;
  }

  const handleContractSelect = (contract) => {
    selectContract(contract);
    setActiveContractId(contract.id);
    setView('viewer');
  };

  const handleBack = () => setView('dashboard');

  if (view === 'viewer' && activeContract) {
    return (
      <ContractViewer
        contract={activeContract}
        contractFull={activeContractFull}
        onBack={handleBack}
        onContractSelect={handleContractSelect}
      />
    );
  }

  return <Dashboard onContractSelect={handleContractSelect} />;
}

export default function App() {
  return (
    <AuthProvider>
      <ContractProvider>
        <ObligationProvider>
          <ConnectionProvider>
            <LinkProvider>
              <AppContent />
            </LinkProvider>
          </ConnectionProvider>
        </ObligationProvider>
      </ContractProvider>
    </AuthProvider>
  );
}
