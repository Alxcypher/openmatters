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
