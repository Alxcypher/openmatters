import { useState, useCallback } from 'react';

export function useNavigation() {
  const [selectedClauseId, setSelectedClauseId] = useState(null);
  const [expandedClauses, setExpandedClauses] = useState(new Set());
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState(null);
  const [riskFilter, setRiskFilter] = useState(null);

  const selectClause = useCallback((id) => {
    setSelectedClauseId(id);
  }, []);

  const toggleExpand = useCallback((id) => {
    setExpandedClauses((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  }, []);

  const filteredClauses = useCallback(
    (clauses) => {
      if (!clauses) return [];
      let result = clauses;

      if (searchQuery) {
        const q = searchQuery.toLowerCase();
        result = result.filter((clause) => {
          const title = (clause.title || '').toLowerCase();
          const summary = (clause.summary || '').toLowerCase();
          const content = (clause.content || '').toLowerCase();
          return title.includes(q) || summary.includes(q) || content.includes(q);
        });
      }

      if (categoryFilter) {
        result = result.filter(
          (clause) => clause.category === categoryFilter
        );
      }

      if (riskFilter) {
        result = result.filter(
          (clause) => clause.riskLevel === riskFilter
        );
      }

      return result;
    },
    [searchQuery, categoryFilter, riskFilter]
  );

  const clearFilters = useCallback(() => {
    setSearchQuery('');
    setCategoryFilter(null);
    setRiskFilter(null);
  }, []);

  return {
    selectedClauseId,
    selectClause,
    expandedClauses,
    toggleExpand,
    searchQuery,
    setSearchQuery,
    categoryFilter,
    setCategoryFilter,
    riskFilter,
    setRiskFilter,
    filteredClauses,
    clearFilters,
  };
}
