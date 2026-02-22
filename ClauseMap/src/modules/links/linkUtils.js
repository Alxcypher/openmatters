import { LINK_TYPES } from './linkConstants';

export function getLinksForClause(links, clauseId, contractId) {
  return links.filter(
    l =>
      (l.sourceClauseId === clauseId && l.sourceContractId === contractId) ||
      (l.targetClauseId === clauseId && l.targetContractId === contractId)
  );
}

export function groupLinksByType(links) {
  const groups = {};
  for (const type of Object.keys(LINK_TYPES)) {
    const matching = links.filter(l => l.type === type);
    if (matching.length > 0) groups[type] = matching;
  }
  return groups;
}

export function buildLinkEdges(links, nodeIds) {
  const nodeIdSet = new Set(nodeIds);
  return links
    .filter(l => nodeIdSet.has(l.sourceClauseId) && nodeIdSet.has(l.targetClauseId))
    .map(l => ({
      source: l.sourceClauseId,
      target: l.targetClauseId,
      type: 'user-link',
      linkType: l.type,
      linkId: l.id,
    }));
}

export function isDuplicateLink(links, sourceContractId, sourceClauseId, targetContractId, targetClauseId) {
  return links.some(
    l =>
      (l.sourceContractId === sourceContractId && l.sourceClauseId === sourceClauseId &&
       l.targetContractId === targetContractId && l.targetClauseId === targetClauseId) ||
      (l.sourceContractId === targetContractId && l.sourceClauseId === targetClauseId &&
       l.targetContractId === sourceContractId && l.targetClauseId === sourceClauseId)
  );
}
