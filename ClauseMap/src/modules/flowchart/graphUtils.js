export function buildGraph(clauses) {
  const nodes = clauses.map(c => ({
    id: c.id,
    title: c.title,
    number: c.number,
    category: c.category,
    riskLevel: c.riskLevel,
    isCritical: c.riskLevel === 'high',
    summary: c.summary
  }));

  const nodeIds = new Set(nodes.map(n => n.id));
  const links = [];
  const linkSet = new Set();

  clauses.forEach(clause => {
    // Parent-child links
    if (clause.children) {
      clause.children.forEach(childId => {
        if (nodeIds.has(childId)) {
          const key = `${clause.id}->${childId}`;
          if (!linkSet.has(key)) {
            links.push({ source: clause.id, target: childId, type: 'hierarchy' });
            linkSet.add(key);
          }
        }
      });
    }
    // Cross-reference links
    if (clause.relatedClauses) {
      clause.relatedClauses.forEach(relId => {
        if (nodeIds.has(relId)) {
          const key1 = `${clause.id}->${relId}`;
          const key2 = `${relId}->${clause.id}`;
          if (!linkSet.has(key1) && !linkSet.has(key2)) {
            links.push({ source: clause.id, target: relId, type: 'reference' });
            linkSet.add(key1);
          }
        }
      });
    }
  });

  return { nodes, links };
}

export function buildGraphWithLinks(clauses, userLinks) {
  const { nodes, links } = buildGraph(clauses);
  const nodeIds = new Set(nodes.map(n => n.id));
  const linkSet = new Set(links.map(l => `${l.source}->${l.target}`));

  // Append intra-contract user links (both clause IDs must exist in current node set)
  if (userLinks && userLinks.length > 0) {
    userLinks.forEach(ul => {
      if (!nodeIds.has(ul.sourceClauseId) || !nodeIds.has(ul.targetClauseId)) return;
      const key1 = `${ul.sourceClauseId}->${ul.targetClauseId}`;
      const key2 = `${ul.targetClauseId}->${ul.sourceClauseId}`;
      if (linkSet.has(key1) || linkSet.has(key2)) return;
      links.push({
        source: ul.sourceClauseId,
        target: ul.targetClauseId,
        type: 'user-link',
        linkType: ul.type,
        linkId: ul.id,
      });
      linkSet.add(key1);
    });
  }

  return { nodes, links };
}
