import { useState, useCallback, useMemo } from 'react';
import { extractObligations } from './ObligationExtractor';

export function useObligations() {
  const [obligations, setObligations] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [activeTypeFilter, setActiveTypeFilter] = useState(null);
  const [activeStatusFilter, setActiveStatusFilter] = useState(null);

  const extractFromContract = useCallback(async (parsedContract, sessionToken) => {
    setIsLoading(true);
    try {
      const result = await extractObligations(parsedContract, sessionToken);
      setObligations(result);
    } finally {
      setIsLoading(false);
    }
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
      prev.map(obl =>
        obl.id === obligationId ? { ...obl, status: 'completed' } : obl
      )
    );
  }, []);

  const snooze = useCallback((obligationId, days) => {
    setObligations(prev =>
      prev.map(obl => {
        if (obl.id !== obligationId) return obl;

        let newDate;
        if (obl.dueDate) {
          newDate = new Date(obl.dueDate);
        } else {
          newDate = new Date();
        }
        newDate.setDate(newDate.getDate() + days);

        const formattedDate = newDate.toLocaleDateString('en-US', {
          year: 'numeric',
          month: 'long',
          day: 'numeric'
        });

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
          dueDate: formattedDate,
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
    extractFromContract,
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
