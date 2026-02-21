import { useState, useCallback, useEffect } from 'react';
import { parseContract } from '../parser/ParserEngine';
import { DEMO_CONTRACT } from '../parser/fallbackData';
import { storage } from './storage';
import { events } from '../../events';
import { useAuthContext } from '../auth/AuthProvider';

const delay = (ms) => new Promise(resolve => setTimeout(resolve, ms));

export function useContracts() {
  const { user, sessionToken } = useAuthContext();
  const userId = user?.email || 'anonymous';

  const [contracts, setContracts] = useState([]);
  const [activeContract, setActiveContract] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [loadingStatus, setLoadingStatus] = useState('');

  // Load contracts from storage on mount and when userId changes
  useEffect(() => {
    const stored = storage.getContracts(userId);
    setContracts(stored);
  }, [userId]);

  const uploadContract = useCallback(async (file) => {
    setIsLoading(true);

    try {
      // Phase 1: Reading file
      setLoadingStatus('Reading file...');
      const rawText = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = (e) => resolve(e.target.result);
        reader.onerror = () => reject(new Error('Failed to read file'));
        reader.readAsText(file);
      });
      await delay(500);

      // Phase 2: Analyzing with AI
      setLoadingStatus('Analyzing contract with AI...');
      const parsed = await parseContract(rawText, sessionToken);
      await delay(1500);

      // Phase 3: Encrypting and storing
      setLoadingStatus('Encrypting and storing...');
      await delay(500);

      const contract = {
        id: crypto.randomUUID(),
        title: parsed.title || file.name,
        rawText,
        parsed,
        uploadedAt: new Date().toISOString(),
        fileName: file.name,
      };

      storage.saveContract(userId, contract);
      setContracts(prev => [...prev, contract]);
      events.emit('contract:uploaded', contract);
    } finally {
      setIsLoading(false);
      setLoadingStatus('');
    }
  }, [userId, sessionToken]);

  const loadDemoContract = useCallback(() => {
    const contract = {
      id: 'demo-' + Date.now(),
      title: DEMO_CONTRACT.title,
      rawText: '',
      parsed: DEMO_CONTRACT,
      uploadedAt: new Date().toISOString(),
      fileName: 'demo-saas-agreement.txt',
    };

    storage.saveContract(userId, contract);
    setContracts(prev => [...prev, contract]);
    events.emit('contract:uploaded', contract);
    return contract;
  }, [userId]);

  const selectContract = useCallback((idOrContract) => {
    // Accept either a contract id (string) or a full contract object
    let contract;
    if (typeof idOrContract === 'string') {
      contract = contracts.find(c => c.id === idOrContract);
    } else if (idOrContract && typeof idOrContract === 'object') {
      contract = idOrContract;
    }
    if (contract) {
      setActiveContract(contract.parsed);
      events.emit('contract:selected', contract);
    }
  }, [contracts]);

  const deleteContract = useCallback((id) => {
    storage.deleteContract(userId, id);
    setContracts(prev => prev.filter(c => c.id !== id));
    if (activeContract && contracts.find(c => c.id === id)?.parsed === activeContract) {
      setActiveContract(null);
    }
  }, [userId, activeContract, contracts]);

  return {
    contracts,
    activeContract,
    isLoading,
    loadingStatus,
    uploadContract,
    loadDemoContract,
    selectContract,
    deleteContract,
  };
}
