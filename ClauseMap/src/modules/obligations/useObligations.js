import { useState, useCallback, useMemo, useRef } from 'react';
import { extractObligations } from './ObligationExtractor';

export function useObligations() {
  const [obligations, setObligations] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [activeTypeFilter, setActiveTypeFilter] = useState(null);
  const [activeStatusFilter, setActiveStatusFilter] = useState(null);
  const loadedContractTitleRef = useRef(null);

  const obligationsRef = useRef(obligations);
  obligationsRef.current = obligations;

  const extractFromContract = useCallback(async (parsedContract, sessionToken) => {
    // Skip if already loaded for this contract
    const contractKey = parsedContract?.title || '';
    if (loadedContractTitleRef.current === contractKey && obligationsRef.current.length > 0) return;

    setIsLoading(true);
    setError('');
    try {
      const result = await extractObligations(parsedContract, sessionToken);
      setObligations(result);
      loadedContractTitleRef.current = contractKey;
    } catch (e) {
      console.error('[Obligations] Extraction failed:', e.message);
      setError(e.message);
      setObligations([]);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const resetForNewContract = useCallback(() => {
    setObligations([]);
    setError('');
    loadedContractTitleRef.current = null;
  }, []);

  const filteredObligations = useMemo(() => {
    return obligations.filter(obl => {
      if (activeTypeFilter && obl.type !== activeTypeFilter) return false;
      if (activeStatusFilter && obl.status !== activeStatusFilter) return false;
      return true;
    });
  }, [obligations, activeTypeFilter, activeStatusFilter]);

  const markComplete = useCallback((obligationId) => {
    setObligations(prev =>
      prev.map(obl => {
        if (obl.id !== obligationId) return obl;
        // Toggle: if completed, revert to calculated status based on dueDate
        if (obl.status === 'completed') {
          const days = obl.daysUntil;
          let status;
          if (days === null || days === undefined) status = 'upcoming';
          else if (days < 0) status = 'overdue';
          else if (days <= 7) status = 'due_soon';
          else status = 'upcoming';
          return { ...obl, status };
        }
        return { ...obl, status: 'completed' };
      })
    );
  }, []);

  const snooze = useCallback((obligationId, days) => {
    setObligations(prev =>
      prev.map(obl => {
        if (obl.id !== obligationId) return obl;

        let newDate;
        if (obl.dueDate) {
          newDate = new Date(obl.dueDate + 'T00:00:00');
        } else {
          newDate = new Date();
        }
        newDate.setDate(newDate.getDate() + days);

        // Store as ISO 8601 date string for cross-browser compatibility
        const isoDate = newDate.toISOString().slice(0, 10);

        const now = new Date();
        const diff = Math.ceil((newDate - now) / (1000 * 60 * 60 * 24));

        let status;
        if (diff < 0) {
          status = 'overdue';
        } else if (diff <= 7) {
          status = 'due_soon';
        } else {
          status = 'upcoming';
        }

        return {
          ...obl,
          dueDate: isoDate,
          daysUntil: diff,
          status
        };
      })
    );
  }, []);

  const stats = useMemo(() => {
    const counts = { upcoming: 0, dueSoon: 0, overdue: 0, completed: 0 };
    for (const obl of obligations) {
      if (obl.status === 'completed') counts.completed++;
      else if (obl.status === 'overdue') counts.overdue++;
      else if (obl.status === 'due_soon') counts.dueSoon++;
      else counts.upcoming++;
    }
    return counts;
  }, [obligations]);

  return {
    obligations,
    isLoading,
    error,
    extractFromContract,
    resetForNewContract,
    activeTypeFilter,
    setActiveTypeFilter,
    activeStatusFilter,
    setActiveStatusFilter,
    filteredObligations,
    markComplete,
    snooze,
    stats
  };
}
