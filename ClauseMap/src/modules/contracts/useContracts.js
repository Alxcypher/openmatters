import { useState, useCallback, useEffect } from 'react';
import { parseContract, cancelParse } from '../parser/ParserEngine';
import { DEMO_CONTRACT } from '../parser/fallbackData';
import { extractText } from './fileReader';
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
  const [uploadError, setUploadError] = useState('');
  const [suites, setSuites] = useState([]);

  // Load contracts and suites from storage on mount and when userId changes
  useEffect(() => {
    const stored = storage.getContracts(userId);
    setContracts(stored);
    setSuites(storage.getSuites(userId));
  }, [userId]);

  const uploadContract = useCallback(async (file) => {
    setIsLoading(true);
    setUploadError('');

    try {
      // Phase 1: Reading file
      setLoadingStatus('Reading file...');
      console.log('[Upload] Phase 1: Extracting text from', file.name, file.type, file.size, 'bytes');
      const rawText = await extractText(file);
      console.log('[Upload] Text extracted:', rawText ? rawText.length + ' chars' : 'EMPTY');

      if (!rawText || rawText.trim().length < 20) {
        throw new Error(
          `Could not extract enough text from "${file.name}" (got ${rawText ? rawText.trim().length : 0} chars). ` +
          'Supported formats: .txt, .pdf, .docx'
        );
      }

      // Phase 2: Analyzing with AI
      setLoadingStatus('Analyzing contract with AI...');
      console.log('[Upload] Phase 2: Sending', rawText.length, 'chars to API for parsing');
      const parsed = await parseContract(rawText, sessionToken);
      console.log('[Upload] Parse result:', parsed?.title, parsed?.clauses?.length, 'clauses');

      // Phase 3: Encrypting and storing
      setLoadingStatus('Encrypting and storing...');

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
      console.log('[Upload] Success! Contract saved:', contract.id, contract.title);
      return contract;
    } catch (e) {
      const msg = e.message || 'Unknown error during upload';
      console.error('[Upload] Failed:', msg, e);
      setUploadError(msg);
      return null;
    } finally {
      setIsLoading(false);
      setLoadingStatus('');
    }
  }, [userId, sessionToken]);

  const cancelUpload = useCallback(() => {
    cancelParse();
    setIsLoading(false);
    setLoadingStatus('');
    setUploadError('Analysis cancelled');
  }, []);

  const clearUploadError = useCallback(() => setUploadError(''), []);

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
    events.emit('contract:deleted', id);
    setContracts(prev => {
      // Check if the deleted contract is the active one (by ID, not reference)
      const deletedContract = prev.find(c => c.id === id);
      if (deletedContract && activeContract === deletedContract.parsed) {
        setActiveContract(null);
      }
      return prev.filter(c => c.id !== id);
    });
    // Also remove from any suites via storage
    setSuites(prev => {
      const updated = prev.map(s => ({
        ...s,
        contractIds: s.contractIds.filter(cid => cid !== id),
      })).filter(s => s.contractIds.length > 0);
      // Persist through storage module
      updated.forEach(s => storage.saveSuite(userId, s));
      // Remove suites that were emptied
      const removedSuites = prev.filter(s => {
        const remaining = s.contractIds.filter(cid => cid !== id);
        return remaining.length === 0;
      });
      removedSuites.forEach(s => storage.deleteSuite(userId, s.id));
      return updated;
    });
  }, [userId, activeContract]);

  const createSuite = useCallback((name, contractIds) => {
    const suite = {
      id: 'suite-' + Date.now(),
      name,
      contractIds,
      createdAt: new Date().toISOString(),
    };
    storage.saveSuite(userId, suite);
    setSuites(prev => [...prev, suite]);
    return suite;
  }, [userId]);

  const addToSuite = useCallback((suiteId, contractId) => {
    setSuites(prev => {
      const updated = prev.map(s => {
        if (s.id !== suiteId) return s;
        if (s.contractIds.includes(contractId)) return s;
        return { ...s, contractIds: [...s.contractIds, contractId] };
      });
      updated.forEach(s => storage.saveSuite(userId, s));
      return updated;
    });
  }, [userId]);

  const removeFromSuite = useCallback((suiteId, contractId) => {
    setSuites(prev => {
      const updated = prev.map(s => {
        if (s.id !== suiteId) return s;
        return { ...s, contractIds: s.contractIds.filter(id => id !== contractId) };
      }).filter(s => s.contractIds.length > 0);
      // Persist through storage module
      updated.forEach(s => storage.saveSuite(userId, s));
      // Delete suites that became empty
      const emptied = prev.filter(s => s.id === suiteId && s.contractIds.length === 1 && s.contractIds[0] === contractId);
      emptied.forEach(s => storage.deleteSuite(userId, s.id));
      return updated;
    });
  }, [userId]);

  const deleteSuite = useCallback((suiteId) => {
    storage.deleteSuite(userId, suiteId);
    setSuites(prev => prev.filter(s => s.id !== suiteId));
  }, [userId]);

  const getSuiteForContract = useCallback((contractId) => {
    return suites.find(s => s.contractIds.includes(contractId)) || null;
  }, [suites]);

  return {
    contracts,
    activeContract,
    isLoading,
    loadingStatus,
    uploadError,
    clearUploadError,
    uploadContract,
    cancelUpload,
    loadDemoContract,
    selectContract,
    deleteContract,
    suites,
    createSuite,
    addToSuite,
    removeFromSuite,
    deleteSuite,
    getSuiteForContract,
  };
}
