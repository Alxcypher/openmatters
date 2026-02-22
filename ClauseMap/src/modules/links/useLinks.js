import { useState, useCallback, useEffect, useRef } from 'react';
import { linkStorage } from './linkStorage';
import { getLinksForClause, isDuplicateLink } from './linkUtils';
import { useAuthContext } from '../auth/AuthProvider';
import { useContractContext } from '../contracts/ContractProvider';
import { events } from '../../events';
import { suggestLinks } from './LinkSuggester';

export function useLinks() {
  const { user, sessionToken } = useAuthContext();
  const { contracts } = useContractContext();
  const userId = user?.email || 'anonymous';

  const [links, setLinks] = useState([]);
  const [suggestions, setSuggestions] = useState([]);
  const [isSuggesting, setIsSuggesting] = useState(false);
  const [typeFilter, setTypeFilter] = useState(null);
  const [importanceFilter, setImportanceFilter] = useState(null);
  const suggestingRef = useRef(false);

  // Load from storage on mount / userId change
  useEffect(() => {
    setLinks(linkStorage.getLinks(userId));
  }, [userId]);

  // Listen for contract deletion — remove orphaned links
  useEffect(() => {
    return events.on('contract:deleted', (contractId) => {
      linkStorage.deleteLinksForContract(userId, contractId);
      setLinks(linkStorage.getLinks(userId));
    });
  }, [userId]);

  const createLink = useCallback((linkData) => {
    const link = {
      id: 'link-' + Date.now(),
      ...linkData,
      source: 'user',
      confirmed: true,
      createdAt: new Date().toISOString(),
    };
    linkStorage.saveLink(userId, link);
    setLinks(prev => [...prev, link]);
    return link;
  }, [userId]);

  const deleteLink = useCallback((linkId) => {
    linkStorage.deleteLink(userId, linkId);
    setLinks(prev => prev.filter(l => l.id !== linkId));
  }, [userId]);

  const getLinksForContract = useCallback((contractId) => {
    return links.filter(
      l => l.sourceContractId === contractId || l.targetContractId === contractId
    );
  }, [links]);

  const getClauseLinks = useCallback((clauseId, contractId) => {
    return getLinksForClause(links, clauseId, contractId);
  }, [links]);

  const checkDuplicate = useCallback((sourceContractId, sourceClauseId, targetContractId, targetClauseId) => {
    return isDuplicateLink(links, sourceContractId, sourceClauseId, targetContractId, targetClauseId);
  }, [links]);

  // Suggestion management
  const addSuggestions = useCallback((newSuggestions) => {
    setSuggestions(newSuggestions);
  }, []);

  const confirmSuggestion = useCallback((suggestion) => {
    const link = {
      ...suggestion,
      id: 'link-' + Date.now(),
      source: 'ai-suggested',
      confirmed: true,
      createdAt: new Date().toISOString(),
    };
    linkStorage.saveLink(userId, link);
    setLinks(prev => [...prev, link]);
    setSuggestions(prev => prev.filter(s => s.id !== suggestion.id));
    return link;
  }, [userId]);

  const rejectSuggestion = useCallback((suggestionId) => {
    setSuggestions(prev => prev.filter(s => s.id !== suggestionId));
  }, []);

  const clearSuggestions = useCallback(() => {
    setSuggestions([]);
  }, []);

  // Filtered links for UI
  const filteredLinks = useCallback((contractId) => {
    let result = links.filter(
      l => l.sourceContractId === contractId || l.targetContractId === contractId
    );
    if (typeFilter) result = result.filter(l => l.type === typeFilter);
    if (importanceFilter) result = result.filter(l => l.importance === importanceFilter);
    return result;
  }, [links, typeFilter, importanceFilter]);

  const confirmedCount = links.filter(l => l.confirmed).length;

  // Trigger AI suggestions for a contract
  const suggestLinksForContract = useCallback(async (contract, contractId) => {
    if (suggestingRef.current) return;
    const confirmed = links.filter(l => l.confirmed);
    if (confirmed.length < 3) return; // Minimum 3 confirmed links
    suggestingRef.current = true;
    setIsSuggesting(true);
    try {
      const results = await suggestLinks(contract, contractId, confirmed, sessionToken);
      // Filter out duplicates against existing links
      const filtered = results.filter(s =>
        !isDuplicateLink(links, s.sourceContractId, s.sourceClauseId, s.targetContractId, s.targetClauseId)
      );
      if (filtered.length > 0) {
        setSuggestions(prev => [...prev, ...filtered]);
      }
    } catch (err) {
      console.error('[useLinks] Suggestion failed:', err.message);
    } finally {
      setIsSuggesting(false);
      suggestingRef.current = false;
    }
  }, [links, sessionToken]);

  // Auto-trigger suggestions when a new contract is uploaded
  useEffect(() => {
    return events.on('contract:uploaded', (uploadedContract) => {
      const confirmed = linkStorage.getLinks(userId).filter(l => l.confirmed);
      if (confirmed.length < 3) return;
      const contract = uploadedContract.parsed;
      const contractId = uploadedContract.id;
      if (contract?.clauses?.length > 0) {
        // Small delay to let the UI settle
        setTimeout(() => suggestLinksForContract(contract, contractId), 500);
      }
    });
  }, [userId, suggestLinksForContract]);

  return {
    links,
    suggestions,
    typeFilter,
    setTypeFilter,
    importanceFilter,
    setImportanceFilter,
    createLink,
    deleteLink,
    getLinksForContract,
    getClauseLinks,
    checkDuplicate,
    filteredLinks,
    addSuggestions,
    confirmSuggestion,
    rejectSuggestion,
    clearSuggestions,
    confirmedCount,
    suggestLinksForContract,
    isSuggesting,
  };
}
