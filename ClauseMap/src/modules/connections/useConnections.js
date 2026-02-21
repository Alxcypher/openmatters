import { useState, useCallback, useEffect } from 'react';
import { useAuthContext } from '../auth/AuthProvider';
import { detectConflicts } from './ConflictDetector';

export function useConnections() {
  const { user, sessionToken } = useAuthContext();
  const userId = user?.email || 'anonymous';
  const storageKey = `reparse_${userId}_connections`;

  const [connections, setConnections] = useState([]);
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  // Load connections from localStorage on mount and when userId changes
  useEffect(() => {
    try {
      const stored = localStorage.getItem(storageKey);
      setConnections(stored ? JSON.parse(stored) : []);
    } catch {
      setConnections([]);
    }
  }, [storageKey]);

  // Persist connections to localStorage whenever they change
  const persist = useCallback((updated) => {
    setConnections(updated);
    localStorage.setItem(storageKey, JSON.stringify(updated));
  }, [storageKey]);

  const linkContracts = useCallback(async (contractA, contractB) => {
    setIsAnalyzing(true);
    try {
      const conflicts = await detectConflicts(contractA.parsed, contractB.parsed, sessionToken);

      const connection = {
        id: 'conn-' + Date.now(),
        contractA,
        contractB,
        conflicts,
        createdAt: new Date().toISOString()
      };

      setConnections(prev => {
        const updated = [...prev, connection];
        localStorage.setItem(storageKey, JSON.stringify(updated));
        return updated;
      });

      return connection;
    } finally {
      setIsAnalyzing(false);
    }
  }, [sessionToken, storageKey]);

  const unlinkContracts = useCallback((connectionId) => {
    setConnections(prev => {
      const updated = prev.filter(c => c.id !== connectionId);
      localStorage.setItem(storageKey, JSON.stringify(updated));
      return updated;
    });
  }, [storageKey]);

  const getConflicts = useCallback((connectionId) => {
    const connection = connections.find(c => c.id === connectionId);
    return connection ? connection.conflicts : [];
  }, [connections]);

  return {
    connections,
    isAnalyzing,
    linkContracts,
    unlinkContracts,
    getConflicts
  };
}
