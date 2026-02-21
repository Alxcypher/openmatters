/**
 * Validates and repairs a parsed contract object against the expected schema.
 * Lenient by design — prefers showing partial data over failing entirely.
 */
export function validateContractSchema(data) {
  const errors = [];

  if (!data || typeof data !== 'object') {
    return { valid: false, errors: ['Data is not an object'] };
  }

  // --- Top-level fields ---

  if (typeof data.title !== 'string' || !data.title.trim()) {
    errors.push('Missing or invalid "title" (expected non-empty string)');
    data.title = data.title || 'Untitled Contract';
  }

  if (!Array.isArray(data.parties)) {
    errors.push('Missing or invalid "parties" (expected array)');
    data.parties = [];
  }

  if (typeof data.effectiveDate !== 'string') {
    data.effectiveDate = data.effectiveDate ? String(data.effectiveDate) : 'Not specified';
  }

  // --- Clauses ---

  if (!Array.isArray(data.clauses) || data.clauses.length < 1) {
    errors.push('Missing or empty "clauses" array (expected at least 1 clause)');
    if (!Array.isArray(data.clauses)) {
      data.clauses = [];
    }
    if (data.clauses.length < 1) {
      return { valid: false, errors };
    }
  }

  const validCategories = new Set([
    'obligations', 'rights', 'definitions', 'termination',
    'liability', 'confidentiality', 'general', 'payment', 'ip', 'dispute'
  ]);
  const validRiskLevels = new Set(['low', 'medium', 'high']);

  data.clauses.forEach((clause, index) => {
    if (!clause.id) {
      errors.push(`Clause at index ${index} missing "id"`);
      clause.id = `c${index + 1}`;
    }

    if (!clause.title) {
      errors.push(`Clause ${clause.id} missing "title"`);
      clause.title = `Clause ${clause.number || clause.id}`;
    }

    if (!clause.content) {
      errors.push(`Clause ${clause.id} missing "content"`);
      clause.content = '';
    }

    if (!clause.summary) {
      errors.push(`Clause ${clause.id} missing "summary"`);
      clause.summary = clause.content
        ? clause.content.substring(0, 100) + (clause.content.length > 100 ? '...' : '')
        : 'No summary available.';
    }

    if (!clause.category || !validCategories.has(clause.category)) {
      errors.push(`Clause ${clause.id} missing or invalid "category" (got "${clause.category}")`);
      clause.category = 'general';
    }

    if (!clause.riskLevel || !validRiskLevels.has(clause.riskLevel)) {
      errors.push(`Clause ${clause.id} missing or invalid "riskLevel" (got "${clause.riskLevel}")`);
      clause.riskLevel = 'low';
    }

    // Ensure optional structural fields exist with sensible defaults
    if (!clause.number) {
      clause.number = clause.id.replace('c', '');
    }

    if (clause.parentId === undefined) {
      clause.parentId = null;
    }

    if (!Array.isArray(clause.children)) {
      clause.children = [];
    }

    if (!Array.isArray(clause.relatedClauses)) {
      clause.relatedClauses = [];
    }

    if (!clause.relationshipReasons || typeof clause.relationshipReasons !== 'object') {
      clause.relationshipReasons = {};
    }
  });

  // --- Definitions ---

  if (!Array.isArray(data.definitions)) {
    errors.push('Missing "definitions" array');
    data.definitions = [];
  }

  data.definitions.forEach((def, index) => {
    if (!def.term) {
      errors.push(`Definition at index ${index} missing "term"`);
      def.term = `Term ${index + 1}`;
    }
    if (!def.definition) {
      def.definition = '';
    }
    if (!def.clauseId) {
      def.clauseId = data.clauses.length > 0 ? data.clauses[0].id : 'c1';
    }
    if (!Array.isArray(def.relatedTerms)) {
      def.relatedTerms = [];
    }
  });

  // --- Key Dates ---

  if (!Array.isArray(data.keyDates)) {
    data.keyDates = [];
  }

  // --- Critical Clauses ---

  if (!Array.isArray(data.criticalClauses)) {
    data.criticalClauses = [];
  }

  // If we got here with errors but the data is structurally usable, still mark as valid
  // because we repaired it. Only mark invalid if clauses are entirely missing.
  const valid = data.clauses.length >= 1;

  return { valid, errors };
}
