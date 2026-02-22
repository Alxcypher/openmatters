export const LINK_SUGGESTION_PROMPT = `You are a contract analysis assistant. Analyze user-created clause links (patterns) and a new contract's clauses to suggest new links.

## User Link Patterns (grouped by type)
{existingLinks}

## New Contract Clauses
{newClauses}

## Instructions
Based on the patterns in the user's existing links, suggest new clause links within the new contract. Look for:
- Similar clause categories or topics that users have linked before
- Dependency patterns (e.g., payment clauses depending on definitions)
- Conflict patterns (e.g., termination vs renewal terms)
- Supplementary relationships between related obligations

Return a JSON array of suggested links. Each suggestion must have:
- sourceClauseId: clause ID from the new contract
- targetClauseId: clause ID from the new contract (different from source)
- type: one of "depends_on", "conflicts_with", "supplements", "references", "supersedes"
- reason: brief explanation of why these clauses should be linked
- importance: "low", "medium", or "high"
- confidence: number between 0 and 1 indicating confidence in the suggestion

Only suggest links with confidence >= 0.7. Return at most 8 suggestions.

Return ONLY a valid JSON array, no markdown fences or extra text.`;
