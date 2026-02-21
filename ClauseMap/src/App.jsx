import React, { useState } from 'react';
import { AuthProvider, useAuthContext } from './modules/auth/AuthProvider';
import { ContractProvider, useContractContext } from './modules/contracts/ContractProvider';
import { ObligationProvider } from './modules/obligations/ObligationProvider';
import { ConnectionProvider } from './modules/connections/ConnectionProvider';
import LoginScreen from './modules/auth/LoginScreen';
import Dashboard from './modules/contracts/Dashboard';
import ContractViewer from './modules/navigator/ContractViewer';

function AppContent() {
  const { isAuthenticated, login, register, loginWithGoogle } = useAuthContext();
  const { activeContract, selectContract } = useContractContext();
  const [view, setView] = useState('dashboard');

  if (!isAuthenticated) {
    return <LoginScreen onAuth={{ login, register, loginWithGoogle }} />;
  }

  const handleContractSelect = (contract) => {
    selectContract(contract.id);
    setView('viewer');
  };

  const handleBack = () => setView('dashboard');

  if (view === 'viewer' && activeContract) {
    return <ContractViewer contract={activeContract} onBack={handleBack} />;
  }

  return <Dashboard onContractSelect={handleContractSelect} />;
}

export default function App() {
  return (
    <AuthProvider>
      <ContractProvider>
        <ObligationProvider>
          <ConnectionProvider>
            <AppContent />
          </ConnectionProvider>
        </ObligationProvider>
      </ContractProvider>
    </AuthProvider>
  );
}
