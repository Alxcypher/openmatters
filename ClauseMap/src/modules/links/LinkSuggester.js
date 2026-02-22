import { LINK_SUGGESTION_PROMPT } from './promptTemplates';
import { LINK_TYPES } from './linkConstants';

function isDemoContract(contract) {
  return contract.title === 'Software as a Service Agreement' &&
    contract.clauses?.some(c => c.id === 'c1' && c.title === 'Definitions');
}

function getDemoSuggestions(contractId) {
  return [
    {
      id: 'suggestion-1',
      sourceContractId: contractId,
      sourceClauseId: 'c6',
      targetContractId: contractId,
      targetClauseId: 'c7',
      type: 'depends_on',
      reason: 'Payment terms (fees, billing cycles) are directly tied to the contract term and renewal periods defined in the Term clause.',
      importance: 'high',
      confidence: 0.92,
    },
    {
      id: 'suggestion-2',
      sourceContractId: contractId,
      sourceClauseId: 'c3',
      targetContractId: contractId,
      targetClauseId: 'c4',
      type: 'supplements',
      reason: 'Provider obligations and Customer obligations are reciprocal — each party\'s duties complement the other\'s.',
      importance: 'medium',
      confidence: 0.88,
    },
    {
      id: 'suggestion-3',
      sourceContractId: contractId,
      sourceClauseId: 'c8',
      targetContractId: contractId,
      targetClauseId: 'c5',
      type: 'references',
      reason: 'The confidentiality clause references and constrains intellectual property protections, particularly around trade secrets.',
      importance: 'medium',
      confidence: 0.78,
    },
    {
      id: 'suggestion-4',
      sourceContractId: contractId,
      sourceClauseId: 'c7',
      targetContractId: contractId,
      targetClauseId: 'c9',
      type: 'depends_on',
      reason: 'Termination and renewal conditions affect how liability and indemnification obligations apply post-termination.',
      importance: 'high',
      confidence: 0.85,
    },
  ];
}

function condenseClauses(clauses) {
  return (clauses || []).map(c => ({
    id: c.id,
    number: c.number,
    title: c.title,
    summary: c.summary,
    category: c.category,
    content: c.content ? c.content.substring(0, 500) : '',
  }));
}

function formatExistingLinks(links) {
  const grouped = {};
  for (const type of Object.keys(LINK_TYPES)) {
    const matching = links.filter(l => l.type === type && l.confirmed);
    if (matching.length > 0) {
      grouped[type] = matching.map(l => ({
        source: l.sourceClauseId,
        target: l.targetClauseId,
        reason: l.reason || '',
        importance: l.importance,
      }));
    }
  }
  return JSON.stringify(grouped, null, 2);
}

export async function suggestLinks(contract, contractId, confirmedLinks, sessionToken) {
  // Demo mode: return hardcoded suggestions
  if (isDemoContract(contract)) {
    return getDemoSuggestions(contractId);
  }

  const prompt = LINK_SUGGESTION_PROMPT
    .replace('{existingLinks}', formatExistingLinks(confirmedLinks))
    .replace('{newClauses}', JSON.stringify(condenseClauses(contract.clauses)));

  const response = await fetch('/api/analyze', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${sessionToken}`,
    },
    body: JSON.stringify({
      text: prompt,
      mode: 'link-suggestions',
    }),
  });

  if (!response.ok) {
    const errBody = await response.json().catch(() => ({}));
    throw new Error(errBody.details || errBody.error || `API returned ${response.status}`);
  }

  const data = await response.json();
  let raw = data.result;
  raw = raw.replace(/^```(?:json)?\s*\n?/i, '').replace(/\n?```\s*$/i, '');

  let suggestions;
  try {
    suggestions = JSON.parse(raw);
  } catch {
    console.error('[LinkSuggester] JSON parse failed. Raw:', raw.substring(0, 500));
    throw new Error('AI returned invalid link suggestion data.');
  }

  if (!Array.isArray(suggestions)) {
    throw new Error('AI returned unexpected format for link suggestions.');
  }

  // Filter by confidence >= 0.7 and validate fields
  const validTypes = new Set(Object.keys(LINK_TYPES));
  return suggestions
    .filter(s =>
      s.sourceClauseId && s.targetClauseId &&
      s.sourceClauseId !== s.targetClauseId &&
      validTypes.has(s.type) &&
      (s.confidence == null || s.confidence >= 0.7)
    )
    .map((s, i) => ({
      id: 'suggestion-' + Date.now() + '-' + i,
      sourceContractId: contractId,
      sourceClauseId: s.sourceClauseId,
      targetContractId: contractId,
      targetClauseId: s.targetClauseId,
      type: s.type,
      reason: s.reason || '',
      importance: s.importance || 'medium',
      confidence: s.confidence || 0.7,
    }));
}
